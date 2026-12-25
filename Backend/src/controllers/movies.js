import { validateId, validateListing } from '../utils/validation.js';
import { HttpError } from '../utils/http-error.js';

export function movieControllers(movies) {
  const send = handler => async (req, res, next) => {
    try {
      res.json(await handler(req));
    } catch (error) {
      next(error);
    }
  };
  const detail = project => send(async req => {
    if (Object.keys(req.query).length) throw new HttpError(400, 'This endpoint does not accept query parameters.');
    return project(await movies.details(validateId(req.params.id)));
  });
  return {
    list: mode => send(req => movies.list(mode, validateListing(req.query, mode))),
    genres: send(req => {
      if (Object.keys(req.query).length) throw new HttpError(400, 'This endpoint does not accept query parameters.');
      return movies.genres();
    }),
    detail: detail(movie => movie),
    credits: detail(({ cast, director }) => ({ cast, director })),
    trailers: detail(({ trailers }) => ({ results: trailers })),
    related: detail(({ related }) => ({ results: related })),
  };
}
