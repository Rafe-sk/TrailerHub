import { once } from 'node:events';
import { expect, test } from '@playwright/test';
import { createApp } from '../../Backend/src/app';
import { readConfig } from '../../Backend/src/config/env';

test('production browser build requests the real Express application with mocked TMDB', async ({ page }) => {
  const calls = [];
  const app = createApp(readConfig({ TMDB_READ_TOKEN: 'test-only-placeholder' }), {
    fetcher: async (url, options) => {
      calls.push([url.pathname, options.headers.Authorization]);
      if (url.pathname.endsWith('/genre/movie/list')) return Response.json({ genres: [{ id: 28, name: 'Action' }] });
      if (url.pathname.endsWith('/movie/1')) {
        return Response.json({ id: 1, title: 'Full-stack fixture', genres: [], similar: { results: [{ id: 2, title: 'Nearby fixture' }] } });
      }
      return Response.json({ page: 1, total_pages: 1, results: [{ id: 1, title: 'Full-stack fixture', poster_path: '/missing.jpg' }] });
    },
  });
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    await page.route('https://image.tmdb.org/**', route => route.fulfill({ status: 404 }));
    await page.route('**/api/**', async route => {
      const browserUrl = new URL(route.request().url());
      const response = await route.fetch({ url: `http://127.0.0.1:${server.address().port}${browserUrl.pathname}${browserUrl.search}` });
      await route.fulfill({ response });
    });
    await page.goto('/top-rated');
    await expect(page.getByRole('heading', { name: 'Full-stack fixture' })).toBeVisible();
    await expect(page.locator('.poster .artwork-fallback')).toBeVisible();
    await page.getByRole('link', { name: /Full-stack fixture/ }).click();
    await expect(page.getByRole('heading', { name: 'Full-stack fixture' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Nearby fixture' })).toBeVisible();
    expect(calls).toContainEqual(['/3/discover/movie', 'Bearer test-only-placeholder']);
    expect(calls.filter(([path]) => path.endsWith('/movie/1'))).toHaveLength(1);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});
