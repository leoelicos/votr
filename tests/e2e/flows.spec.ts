import { expect, test } from '@playwright/test';
import { createMatchup } from './helpers';

test('home lists the starter matchups with live stats @mobile', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Votr/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Pick a side');
  await expect(page.getByRole('link', { name: /JavaScript vs TypeScript/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /React vs Vue/ })).toBeVisible();
  await expect(page.getByText('Votes cast')).toBeVisible();
});

test('create a matchup, vote, and see the results', async ({ page }) => {
  await createMatchup(page, 'Python', 'Go');
  await expect(page.getByRole('status').filter({ hasText: 'Matchup created' })).toBeVisible();
  await expect(page.getByText('Which side are you on?')).toBeVisible();

  await page.getByRole('button', { name: 'Vote Go' }).click();

  const results = page.getByRole('region', { name: 'Results' });
  await expect(results).toBeVisible();
  await expect(page.getByText('Your pick')).toBeVisible();
  await expect(results).toContainText('1 vote');
  await expect(results).toContainText('Go 100%');
  await expect(page.getByText('Go is running away with it.')).toBeVisible();
  await expect(page.getByRole('button', { name: /^Vote / })).toHaveCount(0);

  // The vote is remembered across reloads (voter cookie + unique index).
  await page.reload();
  await expect(page.getByText('Your pick')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Results' })).toContainText('1 vote');
});

test('one vote per browser, even via the API', async ({ page }) => {
  const id = await createMatchup(page, 'Rust', 'Go');
  await page.getByRole('button', { name: 'Vote Rust' }).click();
  await expect(page.getByText('Your pick')).toBeVisible();
  const again = await page.request.post(`/api/matchups/${id}/vote`, { data: { choice: 2 } });
  expect(again.status()).toBe(409);
  const body = (await again.json()) as { result: string; matchup: { total: number } };
  expect(body).toMatchObject({ result: 'duplicate', matchup: { total: 1 } });
});

test('creating an existing pair (either order) opens the original', async ({ page }) => {
  const first = await createMatchup(page, 'SQLite', 'PostgreSQL');
  await page.goto('/new');
  await page.getByLabel('Contender A').selectOption({ label: 'PostgreSQL' });
  await page.getByLabel('Contender B').selectOption({ label: 'SQLite' });
  await page.getByRole('button', { name: 'Create matchup' }).click();
  await expect(page).toHaveURL(new RegExp(`/m/${first}\\?existing=1$`));
  await expect(page.getByText('That matchup already exists')).toBeVisible();
});

test('validation: both picks required and must differ', async ({ page }) => {
  await page.goto('/new');
  await page.getByRole('button', { name: 'Create matchup' }).click();
  const summary = page.getByRole('alert');
  await expect(summary).toContainText('Fix this to continue');
  await expect(summary).toBeFocused();
  await expect(page.getByLabel('Contender A')).toHaveAttribute('aria-invalid', 'true');

  await page.getByLabel('Contender A').selectOption({ label: 'Deno' });
  await page.getByLabel('Contender B').selectOption({ label: 'Deno' });
  await page.getByRole('button', { name: 'Create matchup' }).click();
  await expect(page.getByRole('alert')).toContainText('A tech cannot battle itself');
  await page.getByRole('link', { name: /A tech cannot battle itself/ }).click();
  await expect(page.getByLabel('Contender B')).toBeFocused();
});

test('swap and surprise me fill the form', async ({ page }) => {
  await page.goto('/new');
  await page.getByLabel('Contender A').selectOption({ label: 'Astro' });
  await page.getByLabel('Contender B').selectOption({ label: 'Next.js' });
  await expect(page.getByText(/Astro\s*vs\s*Next\.js/)).toBeVisible();
  await page.getByRole('button', { name: 'Swap contenders' }).click();
  await expect(page.getByLabel('Contender A')).toHaveValue(
    (await page
      .getByLabel('Contender A')
      .locator('option', { hasText: 'Next.js' })
      .getAttribute('value')) ?? '',
  );
  await page.getByRole('button', { name: 'Surprise me' }).click();
  const a = await page.getByLabel('Contender A').inputValue();
  const b = await page.getByLabel('Contender B').inputValue();
  expect(a).not.toBe('');
  expect(b).not.toBe('');
  expect(a).not.toBe(b);
});

test('results update live while you watch', async ({ page, browser }) => {
  const id = await createMatchup(page, 'Bun', 'Node.js');
  await page.getByRole('button', { name: 'Just show me the results' }).click();
  const results = page.getByRole('region', { name: 'Results' });
  await expect(results).toContainText('0 votes');

  // Someone else votes in another browser.
  const other = await browser.newContext();
  const res = await other.request.post(`/api/matchups/${id}/vote`, { data: { choice: 2 } });
  expect(res.status()).toBe(200);
  await other.close();

  await expect(results).toContainText('1 vote', { timeout: 10_000 });
  await expect(results).toContainText('Node.js 100%');
  // Peeking does not use up your vote.
  await page.getByRole('button', { name: 'Hide results and vote' }).click();
  await expect(page.getByRole('button', { name: 'Vote Bun' })).toBeEnabled();
});

test('search and sort the list', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox', { name: 'Search by technology' }).fill('mongo');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page).toHaveURL(/q=mongo/);
  await expect(page.getByRole('link', { name: /MySQL vs MongoDB/ })).toBeVisible();
  await expect(page.getByRole('link', { name: /React vs Vue/ })).toHaveCount(0);

  await page.getByRole('searchbox', { name: 'Search by technology' }).fill('zzzz');
  await page.getByRole('button', { name: 'Search' }).click();
  await expect(page.getByText('No matchups with “zzzz” yet.')).toBeVisible();

  await page.goto('/');
  await page.getByRole('link', { name: 'Newest' }).click();
  await expect(page).toHaveURL(/sort=new/);
  await expect(page.getByRole('link', { name: 'Newest' })).toHaveAttribute('aria-current', 'page');
});

test('voting works without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('/new');
  await page.getByLabel('Contender A').selectOption({ label: 'tRPC' });
  await page.getByLabel('Contender B').selectOption({ label: 'GraphQL' });
  await page.getByRole('button', { name: 'Create matchup' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('tRPC vs GraphQL');
  await page.getByRole('button', { name: 'Vote tRPC' }).click();
  await expect(page.getByText('Your pick')).toBeVisible();
  await context.close();
});

test('theme switch persists across pages', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('radio', { name: 'Dark' }).check();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.goto('/new');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
});

test('unknown pages and matchups are 404s', async ({ page }) => {
  const res = await page.goto('/m/987654');
  expect(res?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('No contest');
  expect((await page.goto('/nope'))?.status()).toBe(404);
  expect((await page.goto('/m/abc'))?.status()).toBe(404);
});

test('JSON API: health, techs, create, list', async ({ request }) => {
  expect(await (await request.get('/api/health')).json()).toEqual({ ok: true, database: 'demo' });
  const { techs } = (await (await request.get('/api/techs')).json()) as {
    techs: { id: number; name: string }[];
  };
  const id = (n: string) => techs.find((t) => t.name === n)?.id;
  const bad = await request.post('/api/matchups', {
    data: { tech1: id('Vite'), tech2: id('Vite') },
  });
  expect(bad.status()).toBe(422);
  const made = await request.post('/api/matchups', {
    data: { tech1: id('Prisma'), tech2: id('Sequelize') },
  });
  expect(made.status()).toBe(201);
  const list = (await (await request.get('/api/matchups?q=sequelize')).json()) as {
    matchups: { tech1: { name: string } }[];
  };
  expect(list.matchups.map((m) => m.tech1.name)).toContain('Prisma');
});
