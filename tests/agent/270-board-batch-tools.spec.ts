/**
 * Covers: REQ-BOARD-090, REQ-BOARD-091
 *
 * card_get with `cards` and card_batch run in the real notebook: one command
 * reads several cards, one command applies several writes and the board shows
 * them, and a failing op leaves the board exactly as it was.
 */
import { expect, test } from '@playwright/test';
import {
  getWorkspaceStore,
  runBridge,
  runBridgeExpectingError,
  stubBridgeUrl,
  waitForBridgeReady,
  waitForCanvasReady,
} from '../helpers';

async function boardOf(page: import('@playwright/test').Page, boardId: string) {
  const ws = await getWorkspaceStore(page);
  for (const section of ws.workspace.sections) {
    const found = section.pages.find((item: { id: string }) => item.id === boardId);
    if (found) return found.board;
  }
  throw new Error('no board ' + boardId);
}

test.describe('270 - Batch board tools', () => {
  test.beforeEach(async ({ page }) => {
    await stubBridgeUrl(page);
    await page.goto('/');
    await waitForCanvasReady(page);
    await waitForBridgeReady(page);
  });

  test('one card_get reads many cards; one card_batch applies many writes, or none', async ({ page }) => {
    const { boardId } = await runBridge<{ boardId: string }>(page, 'board_create', {
      title: 'Batch',
      actor: 'feature-1',
    });
    for (const title of ['Alpha', 'Beta', 'Gamma']) {
      await runBridge(page, 'card_create', { boardId, title, actor: 'feature-1' });
    }

    const read = await runBridge<{ cards: Array<{ title: string }>; missing: Array<{ card: unknown }> }>(
      page,
      'card_get',
      { boardId, cards: ['#3', 1, 42] },
    );
    expect(read.cards.map((card) => card.title)).toEqual(['Gamma', 'Alpha']);
    expect(read.missing.map((entry) => entry.card)).toEqual([42]);

    const batch = await runBridge<{ applied: number }>(page, 'card_batch', {
      boardId,
      actor: 'feature-1',
      ops: [
        { op: 'claim', card: 1 },
        { op: 'move', card: 1, to: 'doing' },
        { op: 'note', card: 1, text: 'Starting' },
        { op: 'move', card: 2, to: 'done' },
      ],
    });
    expect(batch.applied).toBe(4);
    const board = await boardOf(page, boardId);
    const alpha = board.cards.find((card: { number: number }) => card.number === 1);
    expect(alpha.column).toBe('doing');
    expect(alpha.assignee).toBe('feature-1');
    expect(alpha.notes[0].text).toBe('Starting');
    expect(board.cards.find((card: { number: number }) => card.number === 2).column).toBe('done');

    const failed = await runBridgeExpectingError(page, 'card_batch', {
      boardId,
      actor: 'feature-1',
      ops: [
        { op: 'move', card: 3, to: 'doing' },
        { op: 'move', card: 3, to: 'waiting' },
      ],
    });
    expect(failed.code).toBe('QUESTION_REQUIRED');
    expect(failed.message).toContain('ops[1]');
    expect(await boardOf(page, boardId)).toEqual(board);
  });
});
