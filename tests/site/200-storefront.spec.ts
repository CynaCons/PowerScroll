/**
 * Test 200: Storefront — the landing page on the shared Power tools system
 * Covers: REQ-SITE-003, REQ-SITE-004, REQ-SITE-005, REQ-SITE-006, REQ-SITE-007, REQ-SITE-008
 *
 * The storefront is static HTML that GitHub Pages serves verbatim. The Vite
 * dev server serves the same files at /site/, which is what the page needs:
 * an HTTP origin, so its self-hosted fonts load (Chromium refuses font loads
 * from file:// as a CORS violation). Nothing on the page may come from the
 * network — the test asserts there is no Google Fonts link.
 */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = '/site/index.html';
const NETWORK_NOISE = /\/@vite\/client|Failed to load resource: the server responded with a status of 404/;

test.describe('200 - Storefront', () => {
  test('the hero carries the headline and the primary actions, with the same labels in the header and at the end', async ({ page }) => {
    await page.goto(SITE_URL);
    await expect(page.locator('.pt-hero h1')).toContainText('A visual notebook');
    await expect(page.getByTestId('hero-open')).toHaveAttribute('href', './app/');
    await expect(page.getByTestId('hero-download')).toHaveAttribute('href', /releases\/latest\/download\/PowerScroll\.html$/);
    await expect(page.getByTestId('header-cta')).toHaveText('Open the notebook');
    await expect(page.getByTestId('hero-open')).toHaveText('Open the notebook');
    await expect(page.getByTestId('end-open')).toHaveText('Open the notebook');
  });

  test('the family bar links all nine Power tools, marks PowerScroll as current, and the theme switch cycles', async ({ page }) => {
    await page.goto(SITE_URL);
    const links = page.locator('.pt-familybar nav a');
    await expect(links).toHaveCount(9);
    await expect(page.locator('.pt-familybar a[aria-current="page"]')).toHaveText('PowerScroll');
    await expect(page.locator('.pt-family-card')).toHaveCount(9);
    await expect(page.locator('.pt-family-card[aria-current="page"]')).toContainText('PowerScroll');

    const html = page.locator('html');
    const toggle = page.locator('.pt-theme');
    await expect(toggle).toContainText('Auto');
    await toggle.click();
    await expect(html).toHaveAttribute('data-theme', 'light');
    await toggle.click();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    // The choice survives a reload (stored, applied before paint).
    await page.reload();
    await expect(html).toHaveAttribute('data-theme', 'dark');
    await page.locator('.pt-theme').click();
    await expect(html).not.toHaveAttribute('data-theme', /./);
  });

  test('discovery metadata and captured screenshots are intact, and the page loads clean', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (msg) => { if (msg.type() === 'error') errors.push(msg.text()); });
    page.on('pageerror', (err) => errors.push(String(err)));
    await page.goto(SITE_URL);

    await expect(page).toHaveTitle('PowerScroll: a visual notebook you share with AI agents');
    await expect(page.locator('.pt-familybar-name')).toHaveText('Power Tools for AI agents');
    expect(await page.locator('meta[name="description"]').getAttribute('content')).toContain('notebook');
    expect(await page.locator('link[rel="canonical"]').getAttribute('href')).toBe('https://cynacons.github.io/PowerScroll/');
    expect(await page.locator('meta[property="og:image"]').getAttribute('content')).toMatch(/social-preview\.png$/);
    const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? '{}');
    expect(ld['@type']).toBe('SoftwareApplication');
    expect(ld.downloadUrl).toMatch(/PowerScroll\.html$/);

    // Every product screenshot is a file captured from the running app, shipped next to the page.
    const shots = await page.locator('.pt-frame img').evaluateAll((imgs) => imgs.map((img) => img.getAttribute('src')));
    expect(shots.length).toBeGreaterThanOrEqual(5);
    for (const src of shots) expect(fs.existsSync(path.resolve('site', src!))).toBe(true);
    for (const img of await page.locator('.pt-frame img').all()) {
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((el) => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }

    // The agent board and the plan page are shown, and the tools table lists the board tools.
    await expect(page.locator('#board .pt-frame img')).toHaveCount(3);
    await expect(page.locator('#agents table')).toContainText('card_claim');

    // Both families ship with the site (no Google Fonts request) and must actually load.
    const loaded = await page.evaluate(async () => {
      await document.fonts.ready;
      return Array.from(document.fonts).filter((f) => f.status === 'loaded').map((f) => f.family);
    });
    expect(loaded).toContain('Recursive');
    expect(loaded).toContain('Inter');
    const fontLinks = await page.locator('link[href*="fonts.googleapis.com"], link[href*="fonts.gstatic.com"]').count();
    expect(fontLinks).toBe(0);

    expect(errors.filter((e) => !NETWORK_NOISE.test(e))).toEqual([]);
  });
});
