import express from 'express';
import { allowOrigins, rateLimit, securityHeaders } from './middleware/security.js';
import { handleError } from './middleware/errors.js';
import { movieRoutes } from './routes/movies.js';
import { createMovies } from './services/movies.js';
import { createTmdb } from './services/tmdb.js';
import { HttpError } from './utils/http-error.js';

export function createApp(config, dependencies = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustedProxies?.length) app.set('trust proxy', config.trustedProxies);
  app.set('query parser', 'simple');
  app.use(securityHeaders, allowOrigins(config.trustedOrigins));
  app.get('/api/health', (req, res) => res.json({ status: 'ok', moviesConfigured: Boolean(config.token) }));
  app.use('/api', rateLimit(config.rateLimit, dependencies.now),
    movieRoutes(createMovies(createTmdb(config, dependencies), dependencies.today)));
  app.use((req, res, next) => next(new HttpError(404, 'API endpoint not found.')));
  app.use(handleError);
  return app;
}
