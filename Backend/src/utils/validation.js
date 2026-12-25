import { HttpError } from './http-error.js';

export const industries = {
  hollywood: ['en', 'US'],
  bollywood: ['hi', 'IN'],
  tollywood_telugu: ['te', 'IN'],
  kollywood: ['ta', 'IN'],
  malayalam: ['ml', 'IN'],
};

export function validateListing(query, mode) {
  const allowed = new Set(['page', 'genre', 'year', 'industry', ...(mode === 'search' ? ['q'] : [])]);
  for (const [key, value] of Object.entries(query)) {
    if (!allowed.has(key) || typeof value !== 'string') throw new HttpError(400, 'Invalid query parameters.');
  }
  const page = validateNumber(query.page ?? '1', 1, 500, 'Page');
  const genre = query.genre === undefined ? undefined : validateNumber(query.genre, 1, 99999, 'Genre');
  const year = query.year === undefined ? undefined : validateNumber(query.year, 1870, 2100, 'Year');
  const industry = query.industry;
  if (industry !== undefined && !Object.hasOwn(industries, industry)) throw new HttpError(400, 'Unknown industry.');
  if (mode === 'bollywood' && industry && industry !== 'bollywood') throw new HttpError(400, 'This listing is limited to Bollywood.');
  const q = query.q?.trim();
  if (mode === 'search' && (!q || q.length > 120 || containsControl(q))) {
    throw new HttpError(400, 'Enter a search term of 1 to 120 characters.');
  }
  if (mode === 'search' && (genre || industry)) throw new HttpError(400, 'Title search supports a year filter. Clear genre and industry to search.');
  return { page, genre, year, industry, q };
}

function containsControl(value) {
  return Array.from(value, character => character.charCodeAt(0)).some(code => code < 32 || code === 127);
}

export function validateId(id) {
  return validateNumber(id, 1, 2147483647, 'Movie ID');
}

function validateNumber(value, min, max, field) {
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max) {
    throw new HttpError(400, `${field} must be between ${min} and ${max}.`);
  }
  return Number(value);
}
