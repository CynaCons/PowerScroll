/**
 * Test 258: Lanes shows the agents active now and folds the rest; the board filters apply.
 * Covers: REQ-BOARD-075
 *
 * Owner report 2026-12-01: "too many old deprecated agents are showing" in Lanes. Agents with no
 * sign of life in the Recent window (24 h while Recent is off) fold into an "N inactive" row, and
 * Needs me, Recent and the label filter narrow the lanes as they narrow the cards.
 */
import { expect, test, type Page } from '@playwright/test';
import { runBridge, stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

const HOUR = 60 * 60_000;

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

async function create(page: Page, boardId: string, title: string, labels: string[], actor = 'planner') {
  const made = await runBridge(page, 'card_create', { boardId, title, labels, actor });
  return (made?.card?.number ?? made?.number) as number;
}

/** Push everything `actor` did, and its cards, back by `ms`, presence included. */
async function age(page: Page, boardId: string, actor: string, ms: number, onlyCard?: number) {
  await page.evaluate(({ boardId, actor, ms, onlyCard }) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    store.updateBoard(boardId, (board: any) => {
      const pick = (card: any) => (onlyCard ? card.number === onlyCard : card.assignee === actor || card.createdBy === actor);
      const ids = new Set(board.cards.filter(pick).map((card: any) => card.id));
      return {
        ...board,
        cards: board.cards.map((card: any) => (ids.has(card.id) ? { ...card, createdAt: card.createdAt - ms, updatedAt: card.updatedAt - ms } : card)),
        events: board.events.map((event: any) => (
          (onlyCard ? ids.has(event.cardId) : event.actor === actor) ? { ...event, at: event.at - ms } : event)),
      };
    });
    if (!onlyCard) {
      const presence = (window as any).__POWERNOTE_AGENT_PRESENCE__;
      const actors = { ...presence.getState().actors };
      if (actors[actor]) actors[actor] = { ...actors[actor], lastActionAt: actors[actor].lastActionAt - ms };
      presence.setState({ actors });
    }
  }, { boardId, actor, ms, onlyCard });
}

const laneNames = (page: Page) => page.locator('[data-testid^="agent-lane-status-"]').evaluateAll((nodes) =>
  nodes.map((node) => node.getAttribute('data-testid')!.replace('agent-lane-status-', '')));

test('old agents fold into an inactive row; Recent, Needs me and labels narrow the lanes', async ({ page }) => {
  const boardId = await openBoard(page);
  // An agent that last worked three days ago.
  const legacy = await create(page, boardId, 'Old renderer spike', ['tree'], 'legacy-bot');
  await runBridge(page, 'card_claim', { boardId, card: legacy, actor: 'legacy-bot' });
  await runBridge(page, 'card_move', { boardId, card: legacy, to: 'done', actor: 'legacy-bot' });
  await age(page, boardId, 'legacy-bot', 72 * HOUR);
  // feature-1 finished a card three hours ago and works on another now.
  const earlier = await create(page, boardId, 'Lane model', ['lanes']);
  await runBridge(page, 'card_claim', { boardId, card: earlier, actor: 'feature-1' });
  await runBridge(page, 'card_move', { boardId, card: earlier, to: 'done', actor: 'feature-1' });
  await age(page, boardId, 'feature-1', 3 * HOUR, earlier);
  const current = await create(page, boardId, 'Now card follows the clock', ['lanes']);
  await runBridge(page, 'card_claim', { boardId, card: current, actor: 'feature-1' });
  await runBridge(page, 'card_move', { boardId, card: current, to: 'doing', actor: 'feature-1' });
  // sonnet-1 asked a question two hours ago.
  const asked = await create(page, boardId, 'Ring labels overlap', ['tree']);
  await runBridge(page, 'card_claim', { boardId, card: asked, actor: 'sonnet-1' });
  await runBridge(page, 'card_move', { boardId, card: asked, to: 'waiting', question: 'Fade or push outward?', actor: 'sonnet-1' });
  await age(page, boardId, 'sonnet-1', 2 * HOUR);

  await page.getByTestId('board-view-lanes').click();
  // Active in the last 24 hours: planner (made the cards), feature-1, sonnet-1. legacy-bot folds away.
  await expect.poll(() => laneNames(page)).toEqual(['planner', 'feature-1', 'sonnet-1']);
  const fold = page.getByTestId('agent-lanes-inactive');
  await expect(fold).toContainText('1 inactive agent');
  await expect(fold).toContainText('no activity in the last 24 hours · last seen 3 d ago');
  await fold.click();
  await expect(page.getByTestId('agent-lane-legacy-bot')).toBeVisible();
  await expect(page.getByTestId('agent-lane-legacy-bot')).toHaveClass(/agent-lane--inactive/);
  await fold.click();
  await expect(page.getByTestId('agent-lane-legacy-bot')).toHaveCount(0);

  // Recent, last hour: feature-1's three-hour-old card leaves its tape; a lane waiting on you stays.
  await expect(page.getByTestId(`agent-lane-chip-${earlier}`)).toBeVisible();
  await page.getByTestId('board-filter-recent').click();
  await page.getByTestId('board-recent-window').click();
  await page.getByTestId('board-recent-window-hour').click();
  await expect.poll(() => laneNames(page)).toEqual(['planner', 'feature-1', 'sonnet-1']);
  await expect(page.getByTestId(`agent-lane-chip-${earlier}`)).toHaveCount(0);
  await expect(fold).toContainText('1 inactive agent');
  await expect(fold).toContainText('no activity in the last hour');

  // Needs me: only the lane whose card waits on you.
  await page.getByTestId('board-filter-needs-me').click();
  await expect.poll(() => laneNames(page)).toEqual(['sonnet-1']);
  await expect(page.getByTestId('agent-lanes-inactive')).toHaveCount(0);

  // Labels: only agents with cards carrying the label.
  await page.getByTestId('board-filter-all').click();
  await page.getByTestId('board-label-filter').click();
  await page.getByRole('option', { name: /lanes/ }).click();
  await page.keyboard.press('Escape');
  await expect.poll(() => laneNames(page)).toEqual(['feature-1']);
  await expect(page.getByTestId('agent-lanes-inactive')).toHaveCount(0);
});
