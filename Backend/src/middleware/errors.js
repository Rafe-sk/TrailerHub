import { HttpError } from '../utils/http-error.js';

export function handleError(error, req, res, next) {
  if (res.headersSent) return next(error);
  const expected = error instanceof HttpError;
  const status = expected ? error.status : error instanceof URIError ? 400 : 500;
  const message = expected ? error.message : status === 400 ? 'Invalid URL.' : 'Something went wrong. Try again.';
  if (expected && error.retryAfter != null) res.set('Retry-After', String(error.retryAfter));
  res.set('Cache-Control', 'no-store');
  return res.status(status).json({ error: { message } });
}
