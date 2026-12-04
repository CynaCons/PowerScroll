/**
 * Test 261: a card an agent creates outside To do is assigned to that agent.
 * Covers: REQ-BOARD-078
 *
 * Owner request 2026-12-04 (asked for by his agents): "when agents are creating a card
 * the card is now assigned to that agent, except if the card is in to-do." To do cards
 * stay unassigned so anyone can pick them up; an explicit "assignee" still wins.
 */
import { expect, test, type Page } from '@playwright/test';
import { runBridge, stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

async function openBoard(page: Page) {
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

test('T261: doing, waiting and done cards go to their creator; to do stays open', async ({ page }) => {
  const boardId = await openBoard(page);
  const create = (params: Record<string, unknown>) =>
    runBridge(page, 'card_create', { boardId, actor: 'feature-1', ...params });

  expect((await create({ title: 'Open task' })).assignee).toBeUndefined();
  expect((await create({ title: 'Open too', column: 'todo' })).assignee).toBeUndefined();
  expect((await create({ title: 'On it', column: 'doing' })).assignee).toBe('feature-1');
  expect((await create({ title: 'Asking', column: 'waiting' })).assignee).toBe('feature-1');
  expect((await create({ title: 'Already shipped', column: 'done' })).assignee).toBe('feature-1');

  // The board shows the holder on the card face; the to-do card shows nobody.
  await expect(page.getByTestId('board-card-3').locator('.board-card__assignee')).toContainText('feature-1');
  await expect(page.getByTestId('board-card-1').locator('.board-card__assignee')).not.toContainText('feature-1');

  // board_read filtered by assignee finds the agent's own cards.
  const mine = await runBridge(page, 'board_read', { boardId, assignee: 'feature-1' });
  expect(mine.cards.map((card: any) => card.number)).toEqual([3, 4, 5]);
});

test('T261: an explicit assignee wins over the default', async ({ page }) => {
  const boardId = await openBoard(page);
  const create = (params: Record<string, unknown>) =>
    runBridge(page, 'card_create', { boardId, actor: 'planner', ...params });

  expect((await create({ title: 'For the builder', column: 'doing', assignee: 'feature-2' })).assignee)
    .toBe('feature-2');
  expect((await create({ title: 'Claimed up front', column: 'todo', assignee: 'feature-2' })).assignee)
    .toBe('feature-2');
  expect((await create({ title: 'Nobody yet', column: 'doing', assignee: '' })).assignee).toBeUndefined();
  expect((await create({ title: 'Nobody either', column: 'waiting', assignee: null })).assignee).toBeUndefined();
});
