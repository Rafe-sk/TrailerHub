import { HttpError } from '../utils/http-error.js';

const baseUrl = 'https://api.themoviedb.org/3';
const invalidResponse = () => new HttpError(502, 'The movie service returned an invalid response.');

function secondsUntilRetry(header, now) {
  if (!header) return 10;
  const seconds = /^\d+$/.test(header) ? Number(header) : Math.ceil((Date.parse(header) - now) / 1000);
  return Number.isFinite(seconds) ? Math.max(1, seconds) : 10;
}

export function createTmdb({ token, timeout }, { fetcher = fetch, now = Date.now } = {}) {
  const cache = new Map();
  const pending = new Map();
  let blockedUntil = 0;

  async function request(url, parse) {
    if (!token) throw new HttpError(503, 'Movie data is temporarily unavailable.');
    if (blockedUntil > now()) throw new HttpError(429, 'The movie service is busy. Try again shortly.', Math.ceil((blockedUntil - now()) / 1000));
    try {
      const response = await fetcher(url, {
        redirect: 'error',
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
        signal: AbortSignal.timeout(timeout),
      });
      if (response.status === 429) {
        const delay = secondsUntilRetry(response.headers.get('Retry-After'), now());
        blockedUntil = Math.max(blockedUntil, now() + delay * 1000);
        throw new HttpError(429, 'The movie service is busy. Try again shortly.', delay);
      }
      if (response.status === 404) throw new HttpError(404, 'Movie not found.');
      if (response.status === 401 || response.status === 403) throw new HttpError(503, 'Movie data is temporarily unavailable.');
      if (!response.ok) throw new HttpError(502, 'The movie service is temporarily unavailable.');
      try {
        return parse(await response.json());
      } catch (error) {
        if (error instanceof SyntaxError) throw invalidResponse();
        throw error;
      }
    } catch (error) {
      if (error instanceof HttpError) throw error;
      if (error.name === 'TimeoutError' || error.name === 'AbortError') throw new HttpError(504, 'The movie service took too long to respond.');
      throw new HttpError(502, 'The movie service is temporarily unavailable.');
    }
  }

  return function get(path, params, parse, ttl = 120_000) {
    const url = new URL(baseUrl + path);
    url.searchParams.set('language', 'en-US');
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
    const key = url.href;
    const saved = cache.get(key);
    if (saved?.expires > now()) return Promise.resolve(saved.data);
    if (pending.has(key)) return pending.get(key);
    if (pending.size >= 50) return Promise.reject(new HttpError(503, 'The movie service is busy. Try again shortly.', 2));

    const work = request(url, parse).then(data => {
      cache.delete(key);
      if (cache.size >= 300) cache.delete(cache.keys().next().value);
      cache.set(key, { data, expires: now() + ttl });
      return data;
    }).finally(() => pending.delete(key));
    pending.set(key, work);
    return work;
  };
}

export function requireShape(condition) {
  if (!condition) throw invalidResponse();
}
