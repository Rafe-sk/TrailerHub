import { expect, test } from '@playwright/test';
import { listing, mockApi, movie } from './fixtures';

test('homepage displays category data and opens the trailer dialog', async ({ page }) => {
  const requests = await mockApi(page);
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Trending Fixture', level: 1 })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Top rated movies' }).getByRole('heading', { name: 'Top Rated Fixture' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Upcoming movies' }).getByRole('heading', { name: 'Upcoming Fixture' })).toBeVisible();
  expect(requests.filter(url => url.pathname.endsWith('/trending'))).toHaveLength(1);
  await page.getByRole('link', { name: 'Watch trailer' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('genre, year, industry, pagination, and reset drive the same URL and API state', async ({ page }) => {
  const requests = await mockApi(page);
  await page.goto('/genres');
  await page.getByRole('combobox', { name: 'Genre', exact: true }).selectOption('28');
  await page.getByRole('combobox', { name: 'Release year', exact: true }).selectOption('2024');
  await page.getByRole('combobox', { name: 'Industry', exact: true }).selectOption('bollywood');
  await expect.poll(() => requests.some(url => ['genre=28', 'year=2024', 'industry=bollywood'].every(value => url.search.includes(value)))).toBe(true);
  await page.getByRole('button', { name: 'Go to page 2' }).click();
  await expect(page.getByRole('heading', { name: 'Discovery Page Two' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Release year', exact: true }).selectOption('2023');
  await expect(page.getByRole('heading', { name: 'Discovery Fixture' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page).toHaveURL(/\/genres$/);
  await expect(page.getByRole('combobox', { name: 'Genre', exact: true })).toHaveValue('');
});

test('title search debounces, clears incompatible filters, and handles empty results', async ({ page }) => {
  const requests = await mockApi(page);
  await page.goto('/search?genre=28&industry=bollywood&year=2024');
  const input = page.getByRole('searchbox', { name: 'Movie title' });
  await input.pressSequentially('batman', { delay: 25 });
  await expect(page.getByRole('heading', { name: 'Result for batman' })).toBeVisible();
  const searches = requests.filter(url => url.pathname.endsWith('/search'));
  expect(searches.map(url => url.searchParams.get('q'))).toEqual(['batman']);
  expect(searches[0].searchParams.get('year')).toBe('2024');
  expect(searches[0].searchParams.has('industry')).toBe(false);
  await expect(page.getByRole('combobox', { name: 'Genre', exact: true })).toBeDisabled();
  await input.fill('empty');
  await expect(page.getByRole('heading', { name: 'No movies found' })).toBeVisible();
  await expect(page.getByRole('navigation', { name: 'Movie results pages' })).toHaveCount(0);
});

test('a delayed older search cannot overwrite the newest results', async ({ page }) => {
  await mockApi(page, async (url, route) => {
    if (url.searchParams.get('q') !== 'older') return;
    await new Promise(resolve => setTimeout(resolve, 1000));
    await route.fulfill({ json: listing([movie(1, 'Old result')]) }).catch(() => {});
    return 'handled';
  });
  await page.goto('/search');
  const input = page.getByRole('searchbox');
  const older = page.waitForRequest(url => url.url().includes('q=older'));
  await input.fill('older');
  await older;
  await input.fill('newer');
  await expect(page.getByRole('heading', { name: 'Result for newer' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Old result' })).toHaveCount(0);
});

test('category routes, direct refresh, and browser history select the active list', async ({ page }) => {
  const requests = await mockApi(page);
  await page.goto('/top-rated');
  await expect(page.getByRole('heading', { name: 'Top Rated Fixture' })).toBeVisible();
  expect(requests.some(url => url.pathname.endsWith('/trending'))).toBe(false);
  await page.getByRole('link', { name: 'Upcoming', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Upcoming Fixture' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Upcoming Fixture' })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Top Rated Fixture' })).toBeVisible();
  await page.goForward();
  await expect(page.getByRole('heading', { name: 'Upcoming Fixture' })).toBeVisible();
  await page.goto('/bollywood');
  await expect(page.getByRole('heading', { name: 'Bollywood Fixture' })).toBeVisible();
});

test('details render cast, director, related movies, missing artwork, and missing trailers', async ({ page }) => {
  await mockApi(page);
  await page.goto('/movie/2');
  await expect(page.getByRole('heading', { name: 'Movie Details Fixture' })).toBeVisible();
  await expect(page.getByText('Fixture Director')).toBeVisible();
  await expect(page.getByText('Fixture Performer')).toBeVisible();
  await expect(page.getByRole('img', { name: 'Movie Details Fixture poster unavailable' })).toBeVisible();
  await expect(page.getByText('A YouTube trailer is unavailable for this movie.')).toBeVisible();
  await page.getByRole('link', { name: /Related Fixture/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/movie\/7$/);
  await page.goto('/movie/999');
  await expect(page.getByRole('heading', { name: 'Movie not found' })).toBeVisible();
  await page.goto('/movie/invalid');
  await expect(page.getByRole('heading', { name: 'Invalid movie link' })).toBeVisible();
});

test('loading, invalid payload, and network failures recover through a retry action', async ({ page }) => {
  let attempt = 0;
  let release;
  const delay = new Promise(resolve => { release = resolve; });
  await mockApi(page, async (url, route) => {
    if (!url.pathname.endsWith('/top-rated')) return;
    attempt++;
    if (attempt === 1) {
      await delay;
      return { json: { unexpected: true } };
    }
    if (attempt === 2) {
      await route.abort('internetdisconnected');
      return 'handled';
    }
  });
  await page.goto('/top-rated');
  try {
    await expect(page.getByLabel('Loading movies')).toBeVisible();
  } finally {
    release();
  }
  await expect(page.getByRole('alert')).toContainText('Movie data is unavailable');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('alert')).toContainText('Movie data is unavailable');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Top Rated Fixture' })).toBeVisible();
});

test('429 prevents early manual retries and 500 surfaces a retry action', async ({ page }) => {
  let calls = 0;
  await mockApi(page, url => {
    if (!url.pathname.endsWith('/top-rated')) return;
    calls++;
    return calls === 1 ? { status: 429, headers: { 'Retry-After': '2' }, json: {} } : { status: 500, json: {} };
  });
  await page.goto('/top-rated');
  await expect(page.getByRole('heading', { name: 'Too many requests' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Retry in/ })).toBeDisabled();
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { name: 'Movie data is unavailable' })).toBeVisible();
  expect(calls).toBe(2);
});

test('theme persists and supporting pages and unknown URLs are navigable', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
  await page.getByRole('link', { name: 'Privacy', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Privacy', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Contact', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Contact', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /send|subscribe/i })).toHaveCount(0);
  await page.goto('/not-a-route');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('main routes fit requested viewport widths in both themes with no unexpected console errors', async ({ page }) => {
  test.setTimeout(90_000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (['error', 'warning'].includes(message.type())) errors.push(message.text());
  });
  await mockApi(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  for (const mode of ['dark', 'light']) {
    await page.evaluate(value => localStorage.setItem('trailerhub-theme', value), mode);
    for (const width of [320, 375, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 850 });
      for (const path of ['/', '/search', '/genres', '/top-rated', '/upcoming', '/bollywood', '/movie/1', '/about', '/contact', '/privacy', '/missing']) {
        await page.goto(path);
        await expect(page.locator('main h1')).toBeVisible();
        await expect(page.getByRole('button', { name: mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme' })).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${path}, ${width}px, ${mode}`).toBeLessThanOrEqual(1);
        if (path === '/') {
          await expect(page.getByRole('searchbox')).toBeVisible();
          const bounds = await page.getByRole('searchbox').boundingBox();
          expect(bounds.x + bounds.width).toBeLessThanOrEqual(width);
        }
      }
    }
  }
  expect(errors).toEqual([]);
});

test('mobile menu exposes named controls and the skip link reaches main content', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await mockApi(page);
  await page.goto('/');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  await page.getByRole('button', { name: 'Open navigation' }).click();
  const drawer = page.getByRole('dialog', { name: 'Navigation' });
  await expect(drawer).toBeVisible();
  await drawer.getByRole('link', { name: 'Genres' }).click();
  await expect(drawer).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Discover by genre' })).toBeVisible();
});

test('invalid filters return a recoverable message and connectivity restoration refreshes a failed query', async ({ page }) => {
  let disconnected = true;
  await mockApi(page, async (url, route) => {
    if (url.searchParams.get('genre') === 'invalid') {
      return { status: 400, json: { error: { message: 'Genre must be a numeric ID.' } } };
    }
    if (url.pathname.endsWith('/top-rated') && disconnected) {
      await route.abort('internetdisconnected');
      return 'handled';
    }
  });
  await page.goto('/genres?genre=invalid');
  await expect(page.getByRole('alert')).toContainText('Genre must be a numeric ID.');
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.getByRole('heading', { name: 'Discovery Fixture' })).toBeVisible();
  await page.goto('/top-rated');
  await expect(page.getByRole('alert')).toContainText('Movie data is unavailable');
  await page.evaluate(() => window.dispatchEvent(new Event('offline')));
  disconnected = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(page.getByRole('heading', { name: 'Top Rated Fixture' })).toBeVisible();
});

test('mobile search stays visible while filters collapse and preserve selections', async ({ page }) => {
  await mockApi(page);
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto('/genres');
  const filters = page.getByRole('button', { name: /^Filters/ });
  const genre = page.getByRole('combobox', { name: 'Genre', exact: true });
  const search = page.getByRole('searchbox', { name: 'Movie title' });
  await expect(search).toBeVisible();
  await expect(filters).toHaveAttribute('aria-expanded', 'false');
  await expect(genre).toBeHidden();
  await filters.click();
  await genre.selectOption('28');
  await expect(filters).toHaveText('Filters (1)');
  await filters.click();
  await expect(search).toBeVisible();
  await expect(genre).toBeHidden();
  await filters.click();
  await expect(genre).toHaveValue('28');
});

test('ratings share the same label and a failed trailer thumbnail still opens the player', async ({ page }) => {
  await mockApi(page);
  await page.route('https://i.ytimg.com/**', route => route.abort());
  await page.goto('/');
  await expect(page.locator('.featured .rating')).toHaveText('8.1 TMDB');
  await expect(page.locator('.movie-card .rating').first()).toHaveText('8.1 TMDB');
  await page.goto('/movie/1');
  await expect(page.locator('.detail-hero .rating')).toHaveText('8.1 TMDB');
  await expect(page.locator('.trailer-preview .artwork-fallback')).toBeVisible();
  await page.getByRole('button', { name: 'Play trailer for Movie Details Fixture' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
});
