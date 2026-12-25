import { Router } from 'express';
import { movieControllers } from '../controllers/movies.js';

export function movieRoutes(movies) {
  const router = Router();
  const handlers = movieControllers(movies);
  for (const mode of ['trending', 'search', 'discover', 'top-rated', 'upcoming', 'bollywood']) {
    router.get(`/movies/${mode}`, handlers.list(mode));
  }
  router.get('/bollywood-movies', handlers.list('bollywood'));
  router.get('/genres', handlers.genres);
  router.get('/movies/:id', handlers.detail);
  router.get('/movies/:id/credits', handlers.credits);
  router.get('/movies/:id/trailers', handlers.trailers);
  router.get('/movies/:id/related', handlers.related);
  return router;
}
