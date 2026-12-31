/**
 * Test 276: A small bottom toolbar on touch screens
 * Covers: REQ-TOOL-012, REQ-TOOL-013, REQ-TOOL-014
 *
 * The bar is drawn small but its buttons keep full-size targets that reach
 * past the drawn edge, it stays above the on-screen keyboard, and the zoom
 * control is one chip that makes room for the bar only when there is one.
 */
import { test, expect, type Page } from '@playwright/test';
import { waitForCanvasReady } from '../helpers';

const setTool = (page: Page, tool: string) =>
  page.evaluate((t) => (window as any).__POWERNOTE_STORES__.tool.getState().setTool(t), tool);

const activeShape = (page: Page) =>
  page.evaluate(() => (window as any).__POWERNOTE_STORES__.tool.getState().shapeOptions.shapeType);

test.describe('276a - Phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await waitForCanvasReady(page);
  });

  test('the bar is drawn 36px high and its buttons are 48px tall (REQ-TOOL-012)', async ({ page }) => {
    await setTool(page, 'shape');
    const bar = page.getByTestId('shape-toolbar');
    await expect(bar).toBeVisible();
    const drawn = await bar.evaluate((el) => getComputedStyle(el, '::before').height);
    expect(drawn).toBe('36px');

    for (const button of await bar.locator('button').all()) {
      const box = (await button.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(box.width).toBeGreaterThanOrEqual(40);
    }
    await expect(page.getByTestId('shape-key-rect')).toBeHidden();
  });

  test('a tap just outside the drawn bar still hits the button (REQ-TOOL-012)', async ({ page }) => {
    await setTool(page, 'shape');
    const box = (await page.getByTestId('shape-type-circle').boundingBox())!;
    await page.touchscreen.tap(box.x + box.width / 2, box.y + 2);
    expect(await activeShape(page)).toBe('circle');
    await page.touchscreen.tap(box.x - box.width / 2, box.y + box.height - 2);
    expect(await activeShape(page)).toBe('rect');
  });

  test('cut-off controls fade on the side they are cut (REQ-TOOL-012)', async ({ page }) => {
    await setTool(page, 'shape');
    const strip = page.getByTestId('bottom-toolbar');
    await expect(strip).toHaveAttribute('data-more', 'end');
    await strip.evaluate((el) => { el.scrollLeft = 60; });
    await expect(strip).toHaveAttribute('data-more', 'both');
    await strip.evaluate((el) => { el.scrollLeft = el.scrollWidth; });
    await expect(strip).toHaveAttribute('data-more', 'start');
    await setTool(page, 'draw');
    await expect(strip).toHaveAttribute('data-more', 'none');
  });

  test('the bar and an open popover stay above the on-screen keyboard (REQ-TOOL-013)', async ({ page }) => {
    await setTool(page, 'draw');
    const strip = page.getByTestId('bottom-toolbar');
    const before = (await strip.boundingBox())!;
    await page.getByTestId('color-trigger').tap();
    const popover = page.getByTestId('color-popover');
    await expect(popover).toBeVisible();

    // Headless Chromium has no keyboard: report the visible area as a phone does with one open.
    const keyboard = (height: number) => page.evaluate((h) => {
      const vv = window.visualViewport!;
      Object.defineProperty(vv, 'height', { configurable: true, value: window.innerHeight - h });
      vv.dispatchEvent(new Event('resize'));
    }, height);

    await keyboard(300);
    await expect.poll(async () => { const b = (await strip.boundingBox())!; return b.y + b.height; }).toBeLessThanOrEqual(544);
    const lifted = (await strip.boundingBox())!;
    expect(lifted.y + lifted.height).toBeGreaterThan(530);
    await expect.poll(async () => { const b = (await popover.boundingBox())!; return b.y + b.height; }).toBeLessThanOrEqual(lifted.y);

    await keyboard(60); // browser chrome, not a keyboard
    await expect.poll(async () => (await strip.boundingBox())!.y).toBeCloseTo(before.y, 0);
  });

  test('zoom is one chip that moves up only for the toolbar (REQ-TOOL-014)', async ({ page }) => {
    const zoom = page.getByTestId('zoom-bar');
    await expect(page.getByTestId('zoom-in-btn')).toBeHidden();
    await expect(page.getByTestId('zoom-out-btn')).toBeHidden();
    const corner = (await zoom.boundingBox())!;
    expect(corner.y + corner.height).toBeCloseTo(844, 0);

    await setTool(page, 'draw');
    const strip = (await page.getByTestId('bottom-toolbar').boundingBox())!;
    const raised = (await zoom.boundingBox())!;
    expect(raised.y + raised.height).toBeLessThanOrEqual(strip.y);

    await page.getByTestId('zoom-value-btn').tap();
    await page.getByTestId('zoom-preset-150').tap();
    await expect(page.getByTestId('zoom-percent')).toHaveText('150%');
  });
});

test.describe('276b - Mouse', () => {
  test('the desktop bar and zoom control are unchanged (REQ-TOOL-012, REQ-TOOL-014)', async ({ page }) => {
    await page.goto('/');
    await waitForCanvasReady(page);
    await setTool(page, 'shape');
    const strip = (await page.getByTestId('bottom-toolbar').boundingBox())!;
    expect(strip.height).toBe(46);
    expect(strip.y + strip.height).toBeCloseTo(720 - 16, 0);
    const button = (await page.getByTestId('shape-type-rect').boundingBox())!;
    expect([button.width, button.height]).toEqual([32, 32]);
    await expect(page.getByTestId('shape-key-rect')).toBeVisible();
    await expect(page.getByTestId('zoom-in-btn')).toBeVisible();
  });
});
