const origin = (import.meta.env.VITE_API_ORIGIN || '').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, message, retryAfter) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

async function request(path, { params = {}, signal, validate } = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
  const suffix = query.size ? `?${query}` : '';
  const response = await fetch(`${origin}/api${path}${suffix}`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  const data = await response.json().catch(error => {
    if (error.name === 'AbortError') throw error;
    return null;
  });
  if (!response.ok) {
    throw new ApiError(response.status, data?.error?.message || 'The movie service is unavailable.',
      Number(response.headers.get('Retry-After')) || 0);
  }
  if (!validate(data)) throw new ApiError(502, 'The movie service sent an invalid response.');
  return data;
}

const validMovie = movie => Number.isInteger(movie?.id) && typeof movie.title === 'string';
export const getListing = (category, params, signal) => request(`/movies/${category}`, {
  params, signal,
  validate: data => Number.isInteger(data?.page) && Number.isInteger(data.total_pages)
    && Array.isArray(data.results) && data.results.every(validMovie),
});
export const getGenres = signal => request('/genres', {
  signal, validate: data => Array.isArray(data) && data.every(genre => Number.isInteger(genre?.id) && typeof genre.name === 'string'),
});
export const getMovie = (id, signal) => request(`/movies/${encodeURIComponent(id)}`, {
  signal, validate: data => validMovie(data) && ['genres', 'cast', 'trailers', 'related'].every(key => Array.isArray(data[key])),
});
