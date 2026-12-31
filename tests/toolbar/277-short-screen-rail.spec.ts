/**
 * Test 277: The left rail on a screen shorter than itself
 * Covers: REQ-TOOL-015
 */
import { test, expect } from '@playwright/test';
import { waitForCanvasReady } from '../helpers';

test.describe('277a - Phone held sideways (REQ-TOOL-015)', () => {
  test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

  test('Settings stays in view and every tool can be reached', async ({ page }) => {
    await page.goto('/');
    await waitForCanvasReady(page);

    for (const id of ['nav-hierarchy', 'nav-library', 'nav-search', 'nav-settings']) {
      await expect(page.getByTestId(id)).toBeInViewport({ ratio: 1 });
    }
    const tools = page.getByTestId('nav-tools');
    await expect(tools).toHaveAttribute('data-more', 'end');
    await tools.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(tools).toHaveAttribute('data-more', 'start');
    await expect(page.getByTestId('nav-diagram-tool')).toBeInViewport({ ratio: 1 });
    // Scrolling the tools moves nothing else.
    await page.getByTestId('nav-settings').tap();
    await expect(page.getByTestId('settings-touchdraw-auto')).toBeAttached();
  });
});

test('277b - a normal window shows the whole rail without scrolling (REQ-TOOL-015)', async ({ page }) => {
  await page.goto('/');
  await waitForCanvasReady(page);
  await expect(page.getByTestId('nav-tools')).toHaveAttribute('data-more', 'none');
  await expect(page.getByTestId('nav-diagram-tool')).toBeInViewport({ ratio: 1 });
});
