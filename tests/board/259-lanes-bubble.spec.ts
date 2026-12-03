/**
 * Test 259: active lanes rise to the top, behind a switch the viewer keeps.
 * Covers: REQ-BOARD-076
 *
 * Owner request 2026-12-03: "in lane mode, can we have active lanes pushed to the top like
 * bubbles? Great would be that this bubble behavior is a setting for the user."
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

async function create(page: Page, boardId: string, title: string) {
  const made = await runBridge(page, 'card_create', { boardId, title, actor: 'planner' });
  return (made?.card?.number ?? made?.number) as number;
}

/** Push everything `actor` did back by `ms`, presence included, so it reads as quiet. */
async function age(page: Page, boardId: string, actor: string, ms: number) {
  await page.evaluate(({ boardId, actor, ms }) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    store.updateBoard(boardId, (board: any) => ({
      ...board,
      events: board.events.map((event: any) => (event.actor === actor ? { ...event, at: event.at - ms } : event)),
    }));
    const presence = (window as any).__POWERNOTE_AGENT_PRESENCE__;
    const actors = { ...presence.getState().actors };
    if (actors[actor]) actors[actor] = { ...actors[actor], lastActionAt: actors[actor].lastActionAt - ms };
    presence.setState({ actors });
  }, { boardId, actor, ms });
}

const laneNames = (page: Page) => page.locator('[data-testid^="agent-lane-status-"]').evaluateAll((nodes) =>
  nodes.map((node) => node.getAttribute('data-testid')!.replace('agent-lane-status-', '')));

test('active lanes rise above quiet ones; the switch restores first-appearance order and is kept', async ({ page }) => {
  const boardId = await openBoard(page);
  const model = await create(page, boardId, 'Lane model');
  const ring = await create(page, boardId, 'Ring labels overlap');
  const docs = await create(page, boardId, 'Write the lanes help');
  await runBridge(page, 'card_claim', { boardId, card: model, actor: 'feature-1' });
  await runBridge(page, 'card_move', { boardId, card: model, to: 'doing', actor: 'feature-1' });
  await runBridge(page, 'card_claim', { boardId, card: ring, actor: 'sonnet-1' });
  await runBridge(page, 'card_move', { boardId, card: ring, to: 'waiting', question: 'Fade or push outward?', actor: 'sonnet-1' });

  await page.getByTestId('board-view-lanes').click();
  const bubble = page.getByTestId('agent-lanes-bubble');
  // On by default: waiting on you, then working, then holding nothing.
  await expect(bubble).toBeChecked();
  await expect.poll(() => laneNames(page)).toEqual(['sonnet-1', 'feature-1', 'planner']);

  // feature-1 goes quiet and planner picks up a card: planner rises above feature-1.
  await age(page, boardId, 'feature-1', 20 * 60_000);
  await runBridge(page, 'card_claim', { boardId, card: docs, actor: 'planner' });
  await runBridge(page, 'card_move', { boardId, card: docs, to: 'doing', actor: 'planner' });
  await expect(page.getByTestId('agent-lane-status-feature-1')).toHaveText(/^quiet/);
  await expect.poll(() => laneNames(page)).toEqual(['sonnet-1', 'planner', 'feature-1']);
  // It glided there rather than jumping.
  await expect.poll(() => page.getByTestId('agent-lane-planner').evaluate((row) => row.style.transition)).toContain('transform');

  // Off: the order agents first appeared in, kept in this browser.
  await bubble.click();
  await expect(bubble).not.toBeChecked();
  await expect.poll(() => laneNames(page)).toEqual(['planner', 'feature-1', 'sonnet-1']);
  expect(await page.evaluate(() => localStorage.getItem('powerscroll-lanes-bubble'))).toBe('off');
  await page.getByTestId('board-view-cards').click();
  await page.getByTestId('board-view-lanes').click();
  await expect(page.getByTestId('agent-lanes-bubble')).not.toBeChecked();
  await expect.poll(() => laneNames(page)).toEqual(['planner', 'feature-1', 'sonnet-1']);

  // On again.
  await page.getByTestId('agent-lanes-bubble').click();
  await expect.poll(() => laneNames(page)).toEqual(['sonnet-1', 'planner', 'feature-1']);
  expect(await page.evaluate(() => localStorage.getItem('powerscroll-lanes-bubble'))).toBe('on');
});
