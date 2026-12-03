/**
 * Test 257: the board's Lanes view, one lane per agent.
 * Covers: REQ-BOARD-074
 *
 * Owner pick 2026-12-01 (prototype C, "Now cards"): each agent that acted on the board gets a
 * lane with the card it holds now on the right and the cards it finished trailing to the left.
 */
import { expect, test, type Page } from '@playwright/test';
import { runBridge, stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

async function openBoard(page: Page) {
  // Lanes in order of first appearance; the Active lanes first ordering is T259.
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

async function create(page: Page, boardId: string, title: string, checklist: string[] = [], labels: string[] = []) {
  const made = await runBridge(page, 'card_create', { boardId, title, checklist, labels, actor: 'planner' });
  return (made?.card?.number ?? made?.number) as number;
}

/** Move the presence clock on, as if nobody had acted for `minutes`. */
const later = (page: Page, minutes: number) =>
  page.evaluate((ms) => {
    const store = (window as any).__POWERNOTE_AGENT_PRESENCE__;
    const at = Math.max(...Object.values(store.getState().actors).map((actor: any) => actor.lastActionAt));
    store.getState().setNow(at + ms);
  }, minutes * 60_000);

test('Lanes shows one lane per agent: what it holds now, what it finished, and what needs you', async ({ page }) => {
  const boardId = await openBoard(page);
  const model = await create(page, boardId, 'Lane model from board events', ['Read contract types', 'Group events by actor', 'Unit tests'], ['lanes']);
  const spec = await create(page, boardId, 'Spec for the lane model', ['Write spec']);
  const fade = await create(page, boardId, 'Trail fades after 10 min', ['Fade curve', 'Ghost']);

  // feature-1 works on the lane model and has ticked its first item.
  await runBridge(page, 'card_claim', { boardId, card: model, actor: 'feature-1' });
  await runBridge(page, 'card_move', { boardId, card: model, to: 'doing', actor: 'feature-1' });
  await runBridge(page, 'card_check', { boardId, card: model, item: 1, done: true, actor: 'feature-1' });
  // sonnet-1 finished the spec, then took the trail card and asked the owner a question.
  await runBridge(page, 'card_claim', { boardId, card: spec, actor: 'sonnet-1' });
  await runBridge(page, 'card_move', { boardId, card: spec, to: 'done', actor: 'sonnet-1' });
  await runBridge(page, 'card_claim', { boardId, card: fade, actor: 'sonnet-1' });
  await runBridge(page, 'card_move', { boardId, card: fade, to: 'waiting', question: 'Fade to nothing, or keep a ghost?', actor: 'sonnet-1' });

  await page.getByTestId('board-view-lanes').click();
  await expect(page.getByTestId('agent-lanes')).toBeVisible();

  // One lane per agent that acted, in order of first appearance; the owner never gets one.
  const names = await page.locator('[data-testid^="agent-lane-status-"]').evaluateAll((nodes) =>
    nodes.map((node) => node.getAttribute('data-testid')!.replace('agent-lane-status-', '')));
  expect(names).toEqual(['planner', 'feature-1', 'sonnet-1']);

  // Working: the held card, its first unticked item, progress, context.
  const f1 = page.getByTestId('agent-lane-feature-1');
  await expect(f1).toHaveAttribute('data-status', 'working');
  await expect(page.getByTestId('agent-lane-status-feature-1')).toHaveText(`working · #${model}`);
  await expect(page.getByTestId('agent-lane-now-feature-1')).toContainText(`#${model} Lane model from board events`);
  await expect(page.getByTestId('agent-lane-now-feature-1')).toContainText('lanes');
  await expect(page.getByTestId('agent-lane-item-feature-1')).toHaveText('Group events by actor');
  await expect(page.getByTestId('agent-lane-count-feature-1')).toHaveText('1/3 items');

  // Needs you: the question shows in place; the finished card sits on the tape.
  await expect(page.getByTestId('agent-lane-sonnet-1')).toHaveAttribute('data-status', 'needs');
  await expect(page.getByTestId('agent-lane-question-sonnet-1')).toHaveText('“Fade to nothing, or keep a ghost?”');
  await expect(page.getByTestId('agent-lane-tape-sonnet-1').getByTestId(`agent-lane-chip-${spec}`)).toContainText('Spec for the lane model');

  // An agent holding nothing shows as between cards.
  await expect(page.getByTestId('agent-lane-planner')).toHaveAttribute('data-status', 'idle');
  await expect(page.getByTestId('agent-lane-now-planner')).toContainText('Between cards');

  // Each lane has its own colour, even where the avatar hash would collide.
  const colors = await page.locator('.agent-lane').evaluateAll((nodes) =>
    nodes.map((node) => (node as HTMLElement).style.getPropertyValue('--lane-color')));
  expect(new Set(colors).size).toBe(3);

  // Ten minutes without a sign of life: the working lane goes quiet, the question still waits.
  await later(page, 11);
  await expect(f1).toHaveAttribute('data-status', 'quiet');
  await expect(page.getByTestId('agent-lane-status-feature-1')).toHaveText('quiet 11 min');
  await expect(page.getByTestId('agent-lane-sonnet-1')).toHaveAttribute('data-status', 'needs');
  await page.evaluate(() => (window as any).__POWERNOTE_AGENT_PRESENCE__.getState().clearNow());

  // Finishing the card moves it onto the tape and frees the lane.
  await runBridge(page, 'card_move', { boardId, card: model, to: 'done', actor: 'feature-1' });
  await expect(page.getByTestId('agent-lane-tape-feature-1').getByTestId(`agent-lane-chip-${model}`)).toBeVisible();
  await expect(f1).toHaveAttribute('data-status', 'idle');

  // Cards open from the lane, and the view is kept in this browser.
  await page.getByTestId('agent-lane-now-sonnet-1').click();
  await expect(page.getByTestId('board-card-overlay')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('powerscroll-board-view'))).toBe('lanes');
});

test('Lanes says so when no agent has worked on the board yet', async ({ page }) => {
  await openBoard(page);
  await page.getByTestId('board-view-lanes').click();
  await expect(page.getByTestId('agent-lanes')).toContainText('No agent has worked on this board yet');
});
