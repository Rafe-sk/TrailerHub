import { HttpError } from '../utils/http-error.js';

export function securityHeaders(req, res, next) {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
  });
  next();
}

export function allowOrigins(origins) {
  return (req, res, next) => {
    const origin = req.get('origin');
    res.vary('Origin');
    if (origin) {
      if (!origins.has(origin)) return next(new HttpError(403, 'This origin is not allowed.'));
      res.set({
        'Access-Control-Allow-Origin': origin,
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Expose-Headers': 'Retry-After',
      });
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  };
}

export function rateLimit(limit, now = Date.now) {
  const clients = new Map();
  let pruneAfter = 0;
  return (req, res, next) => {
    const time = now();
    if (time >= pruneAfter) {
      for (const [key, entry] of clients) {
        if (entry.reset <= time) clients.delete(key);
      }
      pruneAfter = time + 60_000;
    }
    const key = req.ip;
    let entry = clients.get(key);
    if (!entry || entry.reset <= time) {
      if (!entry && clients.size >= 10_000) return next(new HttpError(429, 'Too many requests. Try again shortly.', 60));
      entry = { reset: time + 60_000, count: 0 };
      clients.set(key, entry);
    }
    if (++entry.count > limit) {
      return next(new HttpError(429, 'Too many requests. Try again shortly.', Math.ceil((entry.reset - time) / 1000)));
    }
    next();
  };
}
