/**
 * Test 269: Lanes stand up as columns, one per agent, with a Columns | Rows switch.
 * Covers: REQ-BOARD-082
 *
 * Owner request 2026-12-17: "Can we try having lanes which are vertical instead ... Will be more readable".
 */
import { expect, test, type Page } from '@playwright/test';
import { runBridge, stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

async function openBoard(page: Page) {
  await page.addInitScript(() => localStorage.setItem('powerscroll-lanes-bubble', 'off'));
  await stubBridgeUrl(page);
  await page.goto('/');
  await waitForCanvasReady(page);
  await waitForBridgeReady(page);
  await page.getByTestId('nav-hierarchy').click();
  await page.getByTestId('add-board-btn').click();
  await expect(page.getByTestId('board-view')).toBeVisible();
  await page.getByTestId('nav-hierarchy').click();
  return page.evaluate(() => (window as any).__POWERNOTE_STORES__.workspace.getState().activePageId as string);
}

test('Lanes default to columns side by side, header over the Now card over the finished cards', async ({ page }) => {
  const boardId = await openBoard(page);
  const made = async (title: string) => {
    const result = await runBridge(page, 'card_create', { boardId, title, checklist: ['Step'], actor: 'planner' });
    return (result?.card?.number ?? result?.number) as number;
  };
  const done = await made('Finished first');
  const now = await made('Held now');
  await runBridge(page, 'card_claim', { boardId, card: done, actor: 'feature-1' });
  await runBridge(page, 'card_move', { boardId, card: done, to: 'done', actor: 'feature-1' });
  await runBridge(page, 'card_claim', { boardId, card: now, actor: 'feature-1' });
  await runBridge(page, 'card_move', { boardId, card: now, to: 'doing', actor: 'feature-1' });

  await page.getByTestId('board-view-lanes').click();
  const lanes = page.getByTestId('agent-lanes');
  await expect(lanes).toHaveAttribute('data-orientation', 'columns');
  await expect(page.getByTestId('agent-lanes-orientation-columns')).toHaveAttribute('aria-checked', 'true');

  // Lanes sit side by side: same top, increasing left.
  const planner = await page.getByTestId('agent-lane-planner').boundingBox();
  const worker = await page.getByTestId('agent-lane-feature-1').boundingBox();
  expect(Math.abs(planner!.y - worker!.y)).toBeLessThan(2);
  expect(worker!.x).toBeGreaterThan(planner!.x + planner!.width - 2);
  // The idle lane is narrower than the working one.
  expect(planner!.width).toBeLessThan(worker!.width);

  // Within a lane: status header above the Now card above the finished cards.
  const head = await page.getByTestId('agent-lane-status-feature-1').boundingBox();
  const card = await page.getByTestId('agent-lane-now-feature-1').boundingBox();
  const chip = await page.getByTestId(`agent-lane-chip-${done}`).boundingBox();
  expect(head!.y).toBeLessThan(card!.y);
  expect(card!.y + card!.height).toBeLessThanOrEqual(chip!.y);

  // Rows brings back the horizontal lanes, and the choice is kept in this browser.
  await page.getByTestId('agent-lanes-orientation-rows').click();
  await expect(lanes).toHaveAttribute('data-orientation', 'rows');
  const plannerRow = await page.getByTestId('agent-lane-planner').boundingBox();
  const workerRow = await page.getByTestId('agent-lane-feature-1').boundingBox();
  expect(workerRow!.y).toBeGreaterThan(plannerRow!.y + plannerRow!.height - 2);
  expect(await page.evaluate(() => localStorage.getItem('powerscroll-lanes-orientation'))).toBe('rows');
});
