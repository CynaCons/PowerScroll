/**
 * Test 263: the board's filters say what they hide, and one click shows everything.
 * Covers: REQ-BOARD-079
 *
 * Owner report 2026-12-04: on a big board he could not see every task in the Tree; it kept
 * showing only the recent ones. The time window is now one "All time" / "Changed: ..." menu,
 * Needs me is its own toggle, and a "Show all N" link sits beside the count whenever a filter
 * hides cards.
 */
import { expect, test, type Page } from '@playwright/test';
import { runBridge, stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

const DAY = 24 * 60 * 60_000;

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

/** Make `count` cards and push all but the last `fresh` of them three days back. */
async function bigBoard(page: Page, boardId: string, count: number, fresh: number) {
  for (let index = 0; index < count; index++) {
    await runBridge(page, 'card_create', { boardId, title: `Task ${index + 1}`, actor: 'planner' });
  }
  await page.evaluate(({ boardId, old, ms }) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    store.updateBoard(boardId, (board: any) => {
      const aged = new Set(board.cards.filter((card: any) => card.number <= old).map((card: any) => card.id));
      return {
        ...board,
        cards: board.cards.map((card: any) => (aged.has(card.id)
          ? { ...card, createdAt: card.createdAt - ms, updatedAt: card.updatedAt - ms }
          : card)),
        events: board.events.map((event: any) => (aged.has(event.cardId) ? { ...event, at: event.at - ms } : event)),
      };
    });
  }, { boardId, old: count - fresh, ms: 3 * DAY });
}

test('a narrowed board says so, and Show all brings back every card in Cards and Tree', async ({ page }) => {
  const boardId = await openBoard(page);
  await bigBoard(page, boardId, 24, 3);

  // Nothing filtered: the time menu reads All time, no Show all link.
  await expect(page.getByTestId('board-time')).toHaveText(/All time/);
  await expect(page.getByTestId('board-card-count')).toHaveText('Board · 24 cards');
  await expect(page.getByTestId('board-show-all')).toHaveCount(0);

  // The menu: All time first, then the windows.
  await page.getByTestId('board-time').click();
  const options = page.getByRole('listbox', { name: 'Changed in' }).getByRole('option');
  await expect(options).toHaveText(['All time', 'Changed: last hour', 'Changed: last 24 hours', 'Changed: last 7 days', 'Changed: since my last visit']);
  await page.getByTestId('board-time-day').click();
  await expect(page.getByTestId('board-time')).toHaveText(/Last 24 h/);
  await expect(page.getByTestId('board-time')).toHaveClass(/board-filter--active/);
  await expect(page.getByTestId('board-card-count')).toHaveText('Board · 3 of 24 cards');

  // Kept on leaving the board and coming back, and still says so on arrival.
  const canvas = await page.evaluate(() => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    const section = store.workspace.sections.find((item: any) => item.id === store.activeSectionId);
    return { sectionId: section.id, pageId: section.pages.find((item: any) => !item.board).id };
  });
  await page.evaluate(({ sectionId, pageId }) => {
    (window as any).__POWERNOTE_STORES__.workspace.getState().setActivePage(sectionId, pageId);
  }, canvas);
  await expect(page.getByTestId('board-view')).toHaveCount(0);
  await page.evaluate(({ sectionId, pageId }) => {
    (window as any).__POWERNOTE_STORES__.workspace.getState().setActivePage(sectionId, pageId);
  }, { sectionId: canvas.sectionId, pageId: boardId });
  await expect(page.getByTestId('board-time')).toHaveText(/Last 24 h/);
  await expect(page.getByTestId('board-show-all')).toHaveText('Show all 24');

  // Tree: the old cards are there but faded while the window is on.
  await page.getByTestId('board-view-tree').click();
  // (the three fresh cards and their path to the hub stay at full ink; the rest fade)
  await expect.poll(() => page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__?.recent())).toEqual(expect.arrayContaining([22, 23, 24]));
  const lit = await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.recent().length as number);
  expect(lit).toBeLessThan(24);

  // Needs me now combines with the window and toggles off on a second click.
  await page.getByTestId('board-filter-needs-me').click();
  await expect(page.getByTestId('board-filter-needs-me')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('board-card-count')).toHaveText('Board · 0 of 24 cards');
  await page.getByTestId('board-filter-needs-me').click();
  await expect(page.getByTestId('board-filter-needs-me')).toHaveAttribute('aria-pressed', 'false');
  await page.getByTestId('board-filter-needs-me').click();

  // One click: every filter off, every card in the tree at full ink, and the choice is kept.
  await page.getByTestId('board-show-all').click();
  await expect(page.getByTestId('board-card-count')).toHaveText('Board · 24 cards');
  await expect(page.getByTestId('board-time')).toHaveText(/All time/);
  await expect(page.getByTestId('board-filter-needs-me')).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__?.recent())).toBeNull();
  const cardNodes = await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes().filter((node: any) => node.kind === 'card').length);
  expect(cardNodes).toBe(24);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('powerscroll-board-recent') ?? '{}'));
  expect(saved).toEqual({ on: false, window: 'day' });
});

test('an empty window offers both a wider window and every card', async ({ page }) => {
  const boardId = await openBoard(page);
  await bigBoard(page, boardId, 4, 0);
  await page.getByTestId('board-time').click();
  await page.getByTestId('board-time-hour').click();
  await expect(page.getByTestId('board-recent-empty')).toContainText('Nothing changed in the last hour.');
  await expect(page.getByTestId('board-recent-widen')).toHaveText('Show the last 7 days');
  await page.getByTestId('board-recent-all').click();
  await expect(page.getByTestId('board-card-count')).toHaveText('Board · 4 cards');
  await expect(page.getByTestId('board-recent-empty')).toHaveCount(0);
});
