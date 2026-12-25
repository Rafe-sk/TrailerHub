export function movie(id, title, fields = {}) {
  return {
    id, title, overview: 'Fixture overview.', release_date: '2024-03-01',
    vote_average: 8.1, poster_path: null, backdrop_path: null, ...fields,
  };
}

export function listing(results, page = 1, total_pages = 1) {
  return { page, total_pages, total_results: results.length, results };
}

export async function mockApi(page, override) {
  const requests = [];
  await page.route('https://i.ytimg.com/**', route => route.fulfill({
    contentType: 'image/gif',
    body: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
  }));
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ body: '<title>Mocked YouTube player</title>', contentType: 'text/html' }));
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url());
    requests.push(url);
    const custom = await override?.(url, route);
    if (custom === 'handled') return;
    if (custom) return route.fulfill(custom);
    const endpoint = url.pathname;
    const number = Number(url.searchParams.get('page') || 1);
    if (endpoint === '/api/genres') return route.fulfill({ json: [{ id: 28, name: 'Action' }, { id: 18, name: 'Drama' }] });
    if (endpoint.endsWith('/search')) {
      const q = url.searchParams.get('q');
      return route.fulfill({ json: listing(q === 'empty' ? [] : [movie(1, `Result for ${q}`)], number) });
    }
    if (endpoint.endsWith('/top-rated')) return route.fulfill({ json: listing([movie(2, 'Top Rated Fixture')], number, 3) });
    if (endpoint.endsWith('/upcoming')) return route.fulfill({ json: listing([movie(3, 'Upcoming Fixture')]) });
    if (endpoint.endsWith('/bollywood')) return route.fulfill({ json: listing([movie(5, 'Bollywood Fixture')]) });
    if (endpoint.endsWith('/discover')) return route.fulfill({ json: listing([movie(4, number === 1 ? 'Discovery Fixture' : 'Discovery Page Two')], number, 2) });
    if (endpoint.endsWith('/trending')) return route.fulfill({ json: listing([movie(1, 'Trending Fixture')]) });
    if (endpoint.endsWith('/999')) return route.fulfill({ status: 404, json: { error: { message: 'Movie not found.' } } });
    return route.fulfill({ json: movie(1, 'Movie Details Fixture', {
      tagline: 'A fixture tagline', runtime: 128,
      genres: [{ id: 28, name: 'Action' }],
      director: 'Fixture Director', cast: [{ id: 1, name: 'Fixture Performer', character: 'The lead', profile_path: null }],
      related: [movie(7, 'Related Fixture')],
      trailers: endpoint.endsWith('/2') ? [] : [{ key: 'aBcDeFgHi01', name: 'Trailer fixture' }],
    }) });
  });
  return requests;
}
