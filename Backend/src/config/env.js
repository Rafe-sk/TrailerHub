import { isIP } from 'node:net';

function integer(value, fallback, min, max) {
  if (value == null || value === '') return fallback;
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) {
    throw new Error('Invalid numeric configuration');
  }
  return Number(value);
}

export function readConfig(env = process.env) {
  const trustedOrigins = new Set((env.FRONTEND_ORIGINS ?? 'http://localhost:5173,http://127.0.0.1:5173')
    .split(',').map(origin => origin.trim()).filter(Boolean).map(origin => {
      const parsed = new URL(origin);
      if (!['http:', 'https:'].includes(parsed.protocol) || parsed.origin !== origin) {
        throw new Error('Invalid frontend origin');
      }
      return origin;
    }));
  const trustedProxies = (env.TRUSTED_PROXY_IPS ?? '').split(',').map(ip => ip.trim()).filter(Boolean);
  if (trustedProxies.some(ip => !isIP(ip))) throw new Error('Invalid trusted proxy address');
  return {
    token: env.TMDB_READ_TOKEN?.trim(),
    host: env.HOST || '127.0.0.1',
    port: integer(env.PORT, 8000, 1, 65535),
    timeout: integer(env.TMDB_TIMEOUT_MS, 7000, 100, 30000),
    rateLimit: integer(env.RATE_LIMIT_PER_MINUTE, 120, 1, 10000),
    trustedOrigins,
    trustedProxies,
  };
}
