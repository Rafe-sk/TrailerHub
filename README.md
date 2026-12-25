# TrailerHub

TrailerHub is a movie discovery app with a responsive **Cinematic Midnight** interface. Browse weekly trends, top-rated titles, upcoming releases, and genres. Movie pages bring together artwork, cast, directors, related titles, and available YouTube trailers.

## Live Demo

[Explore TrailerHub](https://trailerhub-app.vercel.app/)

## Screenshots

These Chromium screenshots were taken from the production build running locally with live TMDB responses. Titles, rankings, and artwork may change as TMDB updates its catalog.

| Discover | Movie details |
| --- | --- |
| ![Dark desktop Discover with a live featured movie](docs/screenshots/desktop-discover.jpg) | ![Dark desktop movie details showing The Batman](docs/screenshots/desktop-movie.jpg) |
| ![Desktop title search with a release-year filter](docs/screenshots/desktop-search.jpg) | ![Desktop Top Rated listing with live TMDB scores](docs/screenshots/desktop-top-rated.jpg) |
| ![Light theme Discover](docs/screenshots/desktop-light.jpg) | |

<p>
  <img src="docs/screenshots/mobile-discover.jpg" alt="Mobile Discover with search visible and filters collapsed" width="265" />
  <img src="docs/screenshots/mobile-movie.jpg" alt="Mobile movie details for The Batman" width="265" />
  <img src="docs/screenshots/mobile-trailer.jpg" alt="Mobile trailer thumbnail and play button" width="265" />
</p>

## Features

- Featured movie, weekly trends, top-rated movies, upcoming releases, genre discovery, and Bollywood browsing
- Debounced title search, collapsible mobile filters, shareable URLs, and pagination
- Consistent TMDB ratings on cards, featured movies, and details, plus cast, directors, related titles, and a trailer preview that opens the YouTube player on request
- Persistent dark and light themes, keyboard navigation, mobile navigation, and reduced-motion support
- Loading, empty, retry, and missing-page states
- Express API with input validation, allowlisted origins, bounded caching, throttling, upstream timeouts, and rate-limit cooldowns

## Technology and architecture

React 18, Vite 6, Material UI 5, Emotion, Framer Motion, React Router 7, TanStack Query 5, and the Inter and Outfit fonts power the frontend. The backend uses Express 5 and Node’s built-in Fetch API. Playwright tests the browser; the API uses the Node test runner.

```mermaid
flowchart LR
  Browser["React browser app"]
  API["Express REST endpoints"]
  Cache["Validation, throttling, and in-memory cache"]
  TMDB["TMDB metadata API"]
  Images["TMDB artwork CDN"]
  Player["YouTube privacy-enhanced player"]

  Browser -->|Public JSON requests| API
  API --> Cache
  Cache -->|Server-held bearer credential| TMDB
  Browser -->|Artwork| Images
  Browser -->|On trailer open| Player
```

```text
TrailerHub/
├── Backend/
│   ├── index.js
│   ├── .env.example
│   ├── src/
│   │   ├── config/          Environment parsing
│   │   ├── controllers/     HTTP handlers
│   │   ├── middleware/      Security and errors
│   │   ├── routes/          Explicit REST endpoints
│   │   ├── services/        TMDB requests and response shaping
│   │   └── utils/           HTTP errors and validation
│   └── test/                API integration tests
├── Frontend/
│   ├── .env.example
│   ├── public/              Brand and attribution artwork
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   └── theme/
│   └── tests/               Chromium and full-stack fixture tests
└── docs/screenshots/
```

## Local development

Use Node.js **22.13 or later** and npm. The release verification used Node 26.9 and npm 11.19.

From the repository root:

```sh
(cd Backend && npm ci)
(cd Frontend && npm ci)
cp -n Backend/.env.example Backend/.env
cp -n Frontend/.env.example Frontend/.env
```

Generate a **TMDB API Read Access Token** in your TMDB account and put it after `TMDB_READ_TOKEN=` in `Backend/.env`. Keep that token in the backend environment.

Run the API and frontend in separate terminals:

```sh
npm --prefix Backend run dev
```

```sh
npm --prefix Frontend run dev
```

Open `http://localhost:5173`. Vite proxies `/api` to the local Express server by default. Without a configured token, the application starts and presents an unavailable state for movie data. Tests use fixtures and need no TMDB account.

### Environment variables

| File | Variable | Purpose |
| --- | --- | --- |
| Backend | `TMDB_READ_TOKEN` | Server-only TMDB bearer credential. |
| Backend | `HOST`, `PORT` | Bind address and port. Defaults are loopback and 8000. |
| Backend | `FRONTEND_ORIGINS` | Exact, comma-separated browser origins. An explicitly empty setting disables cross-origin requests. |
| Backend | `TMDB_TIMEOUT_MS` | Upstream request timeout, default 7000 ms. |
| Backend | `RATE_LIMIT_PER_MINUTE` | Maximum movie API requests per client IP per minute, default 120. |
| Backend | `TRUSTED_PROXY_IPS` | Optional comma-separated exact IPs for reverse proxies you control. |
| Frontend | `API_PROXY_TARGET` | Local Vite proxy target. |
| Frontend | `VITE_API_ORIGIN` | Optional public API origin baked into the build for split hosting. Leave blank for same-origin `/api`. |
| Frontend | `PUBLIC_BASE_PATH` | Optional frontend subpath such as `/trailerhub/`. Defaults to `/`. |

### Verify and build

```sh
npm --prefix Backend run lint
npm --prefix Frontend run lint
npm --prefix Backend test
cd Frontend
npx playwright install chromium
npm test
npm run build
```

If a compatible Chrome is already installed, set `CHROME_EXECUTABLE` to its binary path to use it for browser tests. The browser suite serves a production build locally. To preview the build manually, keep the API running, then use `npm run preview` from `Frontend`. If calling Express directly from preview on port 4173, add that exact preview origin to the backend allowlist.

## API endpoints

All endpoints use GET and return JSON. Listing responses contain `page`, `total_pages`, `total_results`, and `results`. A movie detail response includes cast, director, trailers, and recommendations in one request.

| Endpoint | Purpose |
| --- | --- |
| `/api/health` | Process health and whether movie credentials are configured. |
| `/api/movies/trending` | Weekly trends. Filtering switches to popularity-based discovery for the chosen criteria. |
| `/api/movies/search?q=title` | Title search with optional `year` and `page`. |
| `/api/movies/discover` | Filterable popularity-based discovery. |
| `/api/movies/top-rated` | Vote-average ordering with at least 100 votes. |
| `/api/movies/upcoming` | Release dates over the next 90 days. |
| `/api/movies/bollywood` | Hindi-language discovery in the India region. |
| `/api/bollywood-movies` | Compatibility alias for Bollywood. |
| `/api/genres` | Supported movie genres. |
| `/api/movies/:id` | Aggregate movie detail. |
| `/api/movies/:id/credits` | Cast and director. |
| `/api/movies/:id/trailers` | YouTube trailer metadata. |
| `/api/movies/:id/related` | Related movies. |

Listing filters use `page` (1–500), `genre` (numeric TMDB ID), `year` (1870–2100), and `industry` (`hollywood`, `bollywood`, `tollywood_telugu`, `kollywood`, or `malayalam`). Title search supports year and page; combining title search with genre or industry returns HTTP 400. Industry labels correspond to original language and release region.

Expected failures use a public JSON error message. Invalid inputs return 400, disallowed origins return 403, missing movies return 404, and rate limits return 429 with `Retry-After`. Upstream failures can return 502, 503, or 504. Cache and limits apply per Express process.

## Deployment

1. Install production dependencies for Express and configure its environment. Use `npm start` from `Backend`. Bind to a non-loopback interface only when required by the hosting network.
2. Build the frontend with `npm run build` from `Frontend` and serve `Frontend/dist` over HTTPS.
3. Prefer same-origin hosting with a reverse proxy forwarding `/api/*` to Express. For separate hosting, configure `VITE_API_ORIGIN` before building and allow the exact frontend origin in `FRONTEND_ORIGINS`.
4. Serve actual static assets and API paths first. Configure all remaining frontend paths, including movie and category URLs, to fall back to the SPA’s `index.html`. A static host cannot run Express. For repository-subpath hosting, set `PUBLIC_BASE_PATH` before building and verify the host’s SPA refresh behavior.
5. If using a reverse proxy, configure its exact IP and make the edge overwrite client-supplied forwarding headers. Review the per-process throttle and cache before scaling across multiple replicas. Use host-level TLS and header policies for the SPA.

## Attribution and limitations

This product uses the TMDB API but is not endorsed or certified by TMDB. Movie artwork and metadata belong to their respective rights holders. The TMDB logo in the app is the approved primary short blue asset. See [TMDB’s attribution guidelines](https://developer.themoviedb.org/docs/faq) and [logos page](https://www.themoviedb.org/about/logos-attribution).

Trailer availability depends on YouTube and each video’s embed settings. TrailerHub has no contact delivery, newsletter, or user accounts.

A project license has not been selected. MIT and Apache-2.0 are options for the project code; choose a license before advertising reuse rights. Third-party names, artwork, and media retain their own terms.
