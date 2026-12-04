/**
 * Test 264: the tree grows inward on request.
 * Covers: REQ-BOARD-080
 *
 * Owner request 2026-12-04: "a mode for the tree where new agents are pushing toward the
 * center and not outwards". Owner pick: option C (live work at the core, older finished
 * work pushed out and faded). Driven through the Show menu and `window.__POWERNOTE_BOARD_TREE__`.
 */
import { expect, test, type Page } from '@playwright/test';
import { stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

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

/** One topic: six finished cards (d1 oldest .. d6 newest), one in progress, one waiting, two queued. */
async function seed(page: Page, boardId: string) {
  await page.evaluate((id) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    const now = Date.now();
    const specs: Array<[string, string, number, string | undefined]> = [
      ['d1', 'done', now - 6 * 3_600_000, undefined],
      ['d2', 'done', now - 5 * 3_600_000, undefined],
      ['d3', 'done', now - 4 * 3_600_000, undefined],
      ['d4', 'done', now - 3 * 3_600_000, undefined],
      ['d5', 'done', now - 2 * 3_600_000, undefined],
      ['d6', 'done', now - 1 * 3_600_000, undefined],
      ['work', 'doing', now - 60_000, 'feature-1'],
      ['ask', 'waiting', now - 60_000, 'feature-2'],
      ['q1', 'todo', now - 9_000_000, undefined],
      ['q2', 'todo', now - 9_000_000, undefined],
    ];
    const per: Record<string, number> = {};
    const cards = specs.map(([title, column, at, assignee], index) => {
      const order = per[column] ?? 0;
      per[column] = order + 1;
      return {
        id: title, number: index + 1, title, description: '', column, order, assignee, labels: ['work'],
        checklist: [], notes: [], question: column === 'waiting' ? 'Which way?' : undefined,
        createdBy: 'planner', createdAt: now - 10_000_000 + index, updatedAt: at,
      };
    });
    store.updateBoard(id, () => ({ cards, events: [], nextNumber: cards.length + 1, nextSeq: 1 }));
  }, boardId);
}

interface Node { kind: string; cardId?: string; x: number; y: number; r: number; aged: boolean; nowR: number | null }
const cardsByRadius = async (page: Page) => {
  const nodes = (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes())) as Node[];
  return nodes
    .filter((node) => node.kind === 'card')
    .map((node) => ({ ...node, d: Math.round(Math.hypot(node.x, node.y) * 100) / 100 }))
    .sort((left, right) => left.d - right.d);
};
const ringOf = (list: Array<{ cardId?: string; d: number }>, id: string) => list.find((node) => node.cardId === id)!.d;

test('inward mode puts live work at the core, history newest to oldest outward, older finished cards faded', async ({ page }) => {
  const boardId = await openBoard(page);
  await seed(page, boardId);
  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  await expect.poll(async () => (await cardsByRadius(page)).length).toBe(10);

  // Outward (default): the oldest finished card is next to the topic, queued cards at the tips, nothing faded.
  let list = await cardsByRadius(page);
  expect(list[0].cardId).toBe('d1');
  expect(ringOf(list, 'q1')).toBeGreaterThan(ringOf(list, 'work'));
  expect(list.some((node) => node.aged)).toBe(false);

  await page.getByTestId('board-tree-show').click();
  await expect(page.getByTestId('board-tree-show-inward')).not.toBeChecked();
  await page.getByTestId('board-tree-show-inward').check();
  // The "now" mark only reads on the outward tree.
  await expect(page.getByTestId('board-tree-show-now')).toBeDisabled();
  await expect.poll(async () => (await cardsByRadius(page))[0].cardId).not.toBe('d1');

  list = await cardsByRadius(page);
  const live = Math.max(ringOf(list, 'ask'), ringOf(list, 'work'));
  // Live work first, then finished cards newest to oldest, then the queue at the rim (a ring may hold both).
  for (const id of ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'q1', 'q2']) expect(ringOf(list, id)).toBeGreaterThan(live);
  const done = ['d6', 'd5', 'd4', 'd3', 'd2', 'd1'].map((id) => ringOf(list, id));
  for (let i = 1; i < done.length; i++) expect(done[i]).toBeGreaterThanOrEqual(done[i - 1]);
  for (const id of ['q1', 'q2']) expect(ringOf(list, id)).toBeGreaterThanOrEqual(ringOf(list, 'd1'));

  // The three newest finished cards keep full ink and size; older ones fade and shrink outward.
  const byId = new Map(list.map((node) => [node.cardId, node]));
  for (const id of ['d6', 'd5', 'd4']) expect(byId.get(id)).toMatchObject({ aged: false, r: 6 });
  for (const id of ['d3', 'd2', 'd1']) expect(byId.get(id)!.aged).toBe(true);
  expect(byId.get('d3')!.r).toBeLessThan(6);
  expect(byId.get('d1')!.r).toBeLessThan(byId.get('d3')!.r);
  for (const id of ['work', 'ask', 'q1', 'q2']) expect(byId.get(id)!.aged).toBe(false);
  // No "now" marks on the inward tree.
  const topics = (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes())) as Node[];
  expect(topics.filter((node) => node.kind === 'topic').every((node) => node.nowR === null)).toBe(true);

  // Kept in this browser, and switching back restores the outward tree.
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('powerscroll-tree-show') ?? '{}'));
  expect(saved).toMatchObject({ inward: true });
  await page.keyboard.press('Escape');
  await page.getByTestId('board-view-cards').click();
  await expect(page.getByTestId('board-tree')).toHaveCount(0);
  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  await expect.poll(async () => (await cardsByRadius(page))[0]?.cardId).not.toBe('d1');
  await page.getByTestId('board-tree-show').click();
  await expect(page.getByTestId('board-tree-show-inward')).toBeChecked();
  await page.getByTestId('board-tree-show-inward').uncheck();
  await expect(page.getByTestId('board-tree-show-now')).toBeEnabled();
  await expect.poll(async () => (await cardsByRadius(page))[0].cardId).toBe('d1');
  expect((await cardsByRadius(page)).some((node) => node.aged)).toBe(false);
});
