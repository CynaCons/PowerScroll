/**
 * Test 260: the board uses the full width of a wide screen.
 * Covers: REQ-BOARD-077
 *
 * Owner report 2026-12-04: "In power scroll agent board view, on a big screen the canvas is
 * not taking up full space horizontally." The board was capped at 1510 px and centred.
 */
import { expect, test, type Page } from '@playwright/test';
import { stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

test.use({ viewport: { width: 2560, height: 1200 } });

async function openBoard(page: Page) {
  await stubBridgeUrl(page);
  await page.goto('/');
  await waitForCanvasReady(page);
  await waitForBridgeReady(page);
  await page.getByTestId('nav-hierarchy').click();
  await page.getByTestId('add-board-btn').click();
  await expect(page.getByTestId('board-view')).toBeVisible();
  await page.getByTestId('nav-hierarchy').click();
}

/** Inner width of the board view and the width of a child, in px. */
async function widths(page: Page, selector: string) {
  return page.evaluate((selector) => {
    const view = document.querySelector('[data-testid="board-view"]') as HTMLElement;
    const style = getComputedStyle(view);
    const inner = view.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const el = document.querySelector(selector) as HTMLElement;
    return { inner, el: el.getBoundingClientRect().width };
  }, selector);
}

test('T260: header, content, tree and lanes span the full board width', async ({ page }) => {
  await openBoard(page);

  for (const selector of ['.board-view__header', '.board-view__content']) {
    const { inner, el } = await widths(page, selector);
    expect(inner).toBeGreaterThan(1800);
    expect(Math.abs(el - inner), selector).toBeLessThanOrEqual(2);
  }

  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  {
    const { inner, el } = await widths(page, '[data-testid="board-tree"]');
    expect(el).toBeGreaterThan(inner - 340); // full width less the activity panel
  }

  await page.getByTestId('board-view-lanes').click();
  await expect(page.getByTestId('agent-lanes')).toBeVisible();
  {
    const { inner, el } = await widths(page, '[data-testid="agent-lanes"]');
    expect(el).toBeGreaterThan(inner - 340);
  }
});
