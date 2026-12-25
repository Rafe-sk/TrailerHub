import { industries } from '../utils/validation.js';
import { requireShape } from './tmdb.js';

const array = value => Array.isArray(value) ? value : [];
const string = value => typeof value === 'string' ? value : '';
const number = value => Number.isFinite(value) ? value : null;
const validId = value => Number.isInteger(value) && value > 0;
const image = value => typeof value === 'string' && /^\/[a-zA-Z0-9_.-]+$/.test(value) ? value : null;

function movie(value) {
  return {
    id: value.id,
    title: string(value.title) || string(value.original_title),
    overview: string(value.overview),
    poster_path: image(value.poster_path),
    backdrop_path: image(value.backdrop_path),
    release_date: string(value.release_date),
    vote_average: number(value.vote_average),
    vote_count: number(value.vote_count),
    genre_ids: array(value.genre_ids).filter(validId),
  };
}

function listing(value) {
  requireShape(Array.isArray(value?.results) && Number.isInteger(value.page) && value.page > 0
    && Number.isInteger(value.total_pages) && value.total_pages >= 0);
  return {
    page: value.page,
    total_pages: Math.min(500, value.total_pages),
    total_results: number(value.total_results),
    results: value.results.filter(item => validId(item?.id) && (string(item.title) || string(item.original_title))).map(movie),
  };
}

function genres(value) {
  requireShape(Array.isArray(value));
  return value.filter(item => validId(item?.id) && string(item.name)).map(({ id, name }) => ({ id, name }));
}

function details(value) {
  requireShape(validId(value?.id) && (string(value.title) || string(value.original_title)));
  const cast = array(value.credits?.cast).filter(person => validId(person?.id) && string(person.name)).slice(0, 14)
    .map(person => ({ id: person.id, name: person.name, character: string(person.character), profile_path: image(person.profile_path) }));
  const director = array(value.credits?.crew).find(person => person?.job === 'Director' && string(person.name));
  const trailers = array(value.videos?.results)
    .filter(video => video?.type === 'Trailer' && video.site === 'YouTube' && /^[\w-]{11}$/.test(video.key))
    .sort((a, b) => Number(b.official === true) - Number(a.official === true))
    .map(video => ({ key: video.key, name: string(video.name) }));
  const related = array(value.similar?.results).filter(item => validId(item?.id) && item.id !== value.id && (string(item.title) || string(item.original_title)))
    .slice(0, 8).map(movie);

  return {
    ...movie(value), tagline: string(value.tagline), runtime: number(value.runtime),
    genres: Array.isArray(value.genres) ? genres(value.genres) : [],
    cast, director: director?.name ?? null, trailers, related,
  };
}

export function createMovies(get, today = () => new Date()) {
  return {
    list(mode, { page, genre, year, industry, q }) {
      const common = { page, include_adult: false };
      if (mode === 'search') return get('/search/movie', { ...common, query: q, primary_release_year: year }, listing, 60_000);
      if (mode === 'trending' && !genre && !year && !industry) return get('/trending/movie/week', { page }, listing);
      const [language, region] = industries[mode === 'bollywood' ? 'bollywood' : industry] ?? [];
      const top = mode === 'top-rated';
      const upcoming = mode === 'upcoming';
      const start = today();
      start.setUTCDate(start.getUTCDate() + 1);
      const end = new Date(start);
      end.setUTCDate(end.getUTCDate() + 89);
      const date = value => value.toISOString().slice(0, 10);
      return get('/discover/movie', {
        ...common, with_genres: genre, primary_release_year: year, with_original_language: language, region,
        sort_by: top ? 'vote_average.desc' : upcoming ? 'primary_release_date.asc' : 'popularity.desc',
        'vote_count.gte': top ? 100 : undefined,
        'primary_release_date.gte': upcoming ? date(start) : undefined,
        'primary_release_date.lte': upcoming ? date(end) : undefined,
      }, listing);
    },
    genres: () => get('/genre/movie/list', {}, data => genres(data?.genres), 3_600_000),
    details: id => get(`/movie/${id}`, { append_to_response: 'credits,videos,similar' }, details, 600_000),
  };
}
