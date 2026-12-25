import { once } from 'node:events';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config/env.js';

const sample = { id: 10, title: 'Fixture movie', poster_path: null, vote_average: 8 };
const page = (number = 1) => ({ page: number, total_pages: 2, total_results: 2, results: [sample] });

async function api(t, fetcher = async () => Response.json(page()), env = {}, dependencies = {}) {
  const config = readConfig({ TMDB_READ_TOKEN: 'test-only-placeholder', ...env });
  const server = createApp(config, { fetcher, ...dependencies }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  return (path, options) => fetch(base + '/api' + path, options);
}

test('listing routes validate and translate requests and retain movies without artwork', async t => {
  const upstream = [];
  const call = await api(t, async (url, options) => {
    upstream.push(new URL(url));
    assert.equal(options.headers.Authorization, 'Bearer test-only-placeholder');
    assert.equal(url.searchParams.has('api_key'), false);
    return Response.json(page(Number(url.searchParams.get('page'))));
  }, {}, { today: () => new Date('2025-01-01T16:00:00Z') });

  for (const path of ['/movies/trending', '/movies/search?q=The%20Movie&year=2024', '/movies/discover?genre=28&industry=hollywood',
    '/movies/top-rated?page=2', '/movies/upcoming', '/movies/bollywood', '/bollywood-movies']) {
    const response = await call(path);
    assert.equal(response.status, 200, path);
    assert.equal((await response.json()).results[0].poster_path, null);
  }
  assert.equal(upstream[0].pathname, '/3/trending/movie/week');
  assert.equal(upstream[1].searchParams.get('primary_release_year'), '2024');
  assert.equal(upstream[2].searchParams.get('with_genres'), '28');
  assert.equal(upstream[3].searchParams.get('sort_by'), 'vote_average.desc');
  assert.equal(upstream[3].searchParams.get('vote_count.gte'), '100');
  assert.equal(upstream[4].searchParams.get('primary_release_date.gte'), '2025-01-02');
  assert.equal(upstream[4].searchParams.get('primary_release_date.lte'), '2025-04-01');
  assert.equal(upstream[5].searchParams.get('with_original_language'), 'hi');
  assert.equal(upstream.length, 6, 'Bollywood alias reuses its cached response');
});

test('rejects malformed, repeated, unsupported, and out-of-bounds query values and movie IDs', async t => {
  const call = await api(t, () => assert.fail('Invalid input must never call TMDB'));
  for (const path of ['/movies/discover?page=0', '/movies/discover?page=501', '/movies/discover?page=1&page=2',
    '/movies/discover?genre=abc', '/movies/discover?foo=bar', '/movies/discover?industry=constructor',
    '/movies/search?q=', '/movies/search?q=title&genre=28', '/movies/search?q=title&industry=hollywood',
    '/movies/search?q=one%00two', '/movies/0', '/movies/2147483648', '/movies/nope', '/movies/1?foo=bar']) {
    const response = await call(path);
    assert.equal(response.status, 400, path);
    assert.match((await response.json()).error.message, /./);
  }
});

test('genres and detail subresources respond and share one aggregate upstream request', async t => {
  let detailCalls = 0;
  const call = await api(t, async url => {
    if (url.pathname.includes('/genre/')) return Response.json({ genres: [{ id: 28, name: 'Action' }] });
    detailCalls++;
    assert.equal(url.searchParams.get('append_to_response'), 'credits,videos,similar');
    return Response.json({
      ...sample, genres: [{ id: 28, name: 'Action' }], credits: { crew: [{ name: 'Fixture director', job: 'Director' }], cast: [] },
      videos: { results: [{ type: 'Trailer', site: 'YouTube', key: 'A1234567890' }, { type: 'Trailer', site: 'YouTube', key: 'invalid' }] },
      similar: { results: [{ ...sample, id: 11, title: 'Related fixture' }] },
    });
  });
  assert.deepEqual(await (await call('/genres')).json(), [{ id: 28, name: 'Action' }]);
  const [movie, cast, trailer, related] = await Promise.all(['', '/credits', '/trailers', '/related'].map(async suffix => {
    const response = await call('/movies/10' + suffix);
    assert.equal(response.status, 200);
    return response.json();
  }));
  assert.equal(movie.genres[0].name, 'Action');
  assert.equal(cast.director, 'Fixture director');
  assert.deepEqual(trailer.results.map(item => item.key), ['A1234567890']);
  assert.equal(related.results[0].id, 11);
  assert.equal(detailCalls, 1);
});

test('reports missing credentials without making an upstream request', async t => {
  const call = await api(t, () => assert.fail('No credentials available'), { TMDB_READ_TOKEN: '' });
  assert.deepEqual(await (await call('/health')).json(), { status: 'ok', moviesConfigured: false });
  assert.equal((await call('/movies/trending')).status, 503);
});

test('enforces an upstream timeout', async t => {
  const call = await api(t, async (_, { signal }) => {
    await once(signal, 'abort');
    throw signal.reason;
  }, { TMDB_TIMEOUT_MS: '100' });
  assert.equal((await call('/movies/trending')).status, 504);
});

test('maps upstream 404, credential errors, 500, network failure, and malformed data safely', async t => {
  let response;
  const call = await api(t, async () => {
    if (response instanceof Error) throw response;
    return response;
  });
  for (const [upstream, expected] of [
    [new Response('private diagnostics', { status: 404 }), 404],
    [new Response('private diagnostics', { status: 403 }), 503],
    [new Response('private diagnostics', { status: 500 }), 502],
    [new Error('private diagnostics'), 502],
    [Response.json({ results: [] }), 502],
    [new Response('not valid JSON'), 502],
  ]) {
    response = upstream;
    const result = await call('/movies/10');
    assert.equal(result.status, expected);
    assert.doesNotMatch(await result.text(), /private diagnostics|not valid JSON/);
  }
});

test('respects Retry-After across routes and resumes after cooldown', async t => {
  let time = Date.now();
  let count = 0;
  const call = await api(t, async () => {
    if (++count === 1) return new Response('', { status: 429, headers: { 'Retry-After': '34' } });
    return Response.json(page());
  }, {}, { now: () => time });
  const first = await call('/movies/trending');
  assert.equal(first.status, 429);
  assert.equal(first.headers.get('Retry-After'), '34');
  time += 10_000;
  const second = await call('/movies/upcoming');
  assert.equal(second.status, 429);
  assert.equal(second.headers.get('Retry-After'), '24');
  assert.equal(count, 1);
  time += 24_000;
  assert.equal((await call('/movies/trending')).status, 200);
});

test('applies CORS, security headers, and rate limits without trusting forwarded IP headers', async t => {
  const call = await api(t, undefined, { RATE_LIMIT_PER_MINUTE: '1', FRONTEND_ORIGINS: 'https://portfolio.example' });
  assert.equal((await call('/movies/trending', { headers: { Origin: 'https://invalid.example' } })).status, 403);
  const valid = await call('/movies/trending', { headers: { Origin: 'https://portfolio.example' } });
  assert.equal(valid.headers.get('Access-Control-Allow-Origin'), 'https://portfolio.example');
  assert.equal(valid.headers.get('X-Content-Type-Options'), 'nosniff');
  assert.equal(valid.headers.has('X-Powered-By'), false);
  assert.equal((await call('/movies/upcoming', { headers: { 'X-Forwarded-For': '192.0.2.1' } })).status, 429);
});
