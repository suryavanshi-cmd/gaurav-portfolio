import AxeBuilder from '@axe-core/playwright';
import { expect, test as base } from '@playwright/test';
import { LAB } from '../components/lab/registry.js';
import { posts } from '../components/posts.js';
import { projects } from '../components/projects.js';

const PAGES = [
  '/', '/projects', '/lab', '/port', '/ask', '/writing', '/about', '/story', '/learning', '/learning/day/31',
  ...LAB.map((t) => `/lab/${t.slug}`),
  ...projects.map((p) => `/projects/${p.slug}`),
  ...posts.map((p) => `/blog/${p.slug}`),
];

/* Nothing outside the site is contacted, so a third party cannot fail a run. */
const test = base.extend({
  page: async ({ page }, use) => {
    await page.route((url) => url.hostname !== 'localhost', (route) => route.fulfill({ json: {} }));
    await use(page);
  },
});

const checked = new Map();

for (const path of PAGES) {
  test(`${path} is sound on a phone and a desktop`, async ({ page, request }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

    for (const [width, height, theme] of [[1280, 800, 'light'], [360, 740, 'dark'], [320, 640, 'light']]) {
      await page.setViewportSize({ width, height });
      await page.addInitScript((t) => localStorage.setItem('theme', t), theme);
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `sideways scroll at ${width}px`).toBeLessThanOrEqual(0);

      if (width === 320) continue;
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice']).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`), `${theme} at ${width}px`).toEqual([]);
    }
    expect(errors).toEqual([]);

    const links = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.pathname));
    for (const link of new Set(links)) {
      if (!checked.has(link)) checked.set(link, (await request.get(link)).status());
      expect(checked.get(link), `link to ${link}`).toBeLessThan(400);
    }
  });
}

test('the phone menu fills the screen and navigates, even after scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 780 });
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, 900));
  await expect(page.locator('.nav')).toHaveClass(/is-scrolled/);
  await page.getByRole('button', { name: 'Open menu' }).click();
  await expect.poll(async () => (await page.locator('#nav-sheet').boundingBox()).height).toBeGreaterThan(700);
  await page.locator('#nav-sheet').getByRole('link', { name: 'Projects' }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(page.locator('#nav-sheet')).toBeHidden();
});

test('the assistant answers from the site when no AI key is set', async ({ page }) => {
  await page.goto('/ask');
  await page.getByRole('textbox').fill('Where does Gaurav work?');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toContainText('Bajaj Finserv Health', { timeout: 15_000 });
});

test('pages carry the security headers', async ({ request }) => {
  const headers = (await request.get('/')).headers();
  expect(headers['content-security-policy']).toContain("frame-ancestors 'self'");
  expect(headers['x-frame-options']).toBe('SAMEORIGIN');
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['strict-transport-security']).toBeTruthy();
  const vault = (await request.get('/vault')).headers();
  expect(vault['x-frame-options']).toBe('DENY');
  expect(vault['referrer-policy']).toBe('no-referrer');
});

test('icons and social card exist', async ({ request }) => {
  for (const path of ['/favicon.ico', '/apple-icon.png', '/icon-192.png', '/icon-512.png', '/opengraph-image']) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test('a learning chart switches to 3D, turns and plays', async ({ page }) => {
  await page.goto('/learning/learning');
  await expect(page).toHaveURL(/\/learning$/);
  const card = page.locator('#date-range');
  await expect(card.locator('.ld-side')).toHaveCount(0);
  await card.getByRole('button', { name: '3D' }).click();
  await expect(card.locator('.ld-side').first()).toBeAttached();
  const shape = () => card.locator('.ld-front').first().getAttribute('d');
  const before = await shape();
  await card.getByRole('button', { name: 'Turn right' }).click();
  expect(await shape()).not.toBe(before);
  await card.getByRole('button', { name: 'Play steps' }).click();
  await expect(card.locator('.ld-wide .ld-node.is-active')).toHaveCount(1);
});
