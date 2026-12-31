/**
 * 273 — Live drawing: agents draw shape by shape
 *
 * Covers: REQ-AGENT-083, REQ-AGENT-084, REQ-AGENT-085, REQ-AGENT-086
 */
import { test, expect, type Page } from '@playwright/test';
import { runBridge, runBridgeExpectingError, stubBridgeUrl, waitForCanvasReady } from '../helpers';

const ITEMS = [
  { kind: 'rect', id: 'a', x: 0, y: 0, w: 120, h: 60, label: 'A' },
  { kind: 'rect', id: 'b', x: 260, y: 0, w: 120, h: 60, label: 'B' },
  { kind: 'arrow', from: 'a', to: 'b', label: 'next' },
  { kind: 'ink', points: [[0, 100], [50, 110], [100, 100]], color: 'red' },
];

/** Opacity each drawn thing shows on the canvas right now, by id. */
const opacities = (page: Page, ids: string[]) => page.evaluate((wanted) => {
  const stage = (window as any).Konva?.stages?.[0];
  if (!stage) throw new Error('no stage');
  return wanted.map((id) => {
    return stage.findOne((n: any) => n.attrs.cullId === id)?.opacity() ?? null;
  });
}, ids);

const doc = (page: Page) => page.evaluate(() => {
  const s = (window as any).__POWERNOTE_STORES__;
  return { nodes: s.canvas.getState().nodes, strokes: s.draw.getState().strokes };
});

test.beforeEach(async ({ page }) => {
  await stubBridgeUrl(page);
  await page.goto('/');
  await waitForCanvasReady(page);
  await page.waitForFunction(() => (window as any).__POWERNOTE_BRIDGE__ && (window as any).__POWERNOTE_STORES__);
});

test('shapes are in the notebook at once and appear one by one', async ({ page }) => {
  const result = await runBridge(page, 'draw', { items: ITEMS });
  expect(result.drawn).toBe(4);
  const { nodes, strokes } = await doc(page);
  expect(nodes).toHaveLength(4); // two boxes, the arrow and its label
  expect(strokes).toHaveLength(1);
  const arrow = nodes.find((n: any) => n.id === result.ids[2]);
  expect(arrow.data.startBinding.elementId).toBe(result.ids[0]);
  expect(arrow.data.endBinding.elementId).toBe(result.ids[1]);
  expect(arrow.width).toBeCloseTo(140, 0);

  const shapes = result.ids.slice(0, 3);
  // The first is ahead of the second, and the last has not started.
  await expect.poll(async () => {
    const [a, b, c] = await opacities(page, shapes);
    return a > b && c === 0;
  }, { intervals: [20] }).toBe(true);
  await expect.poll(() => opacities(page, shapes)).toEqual([1, 1, 1]);
});

test('arrows and ink are drawn from start to end, and end complete', async ({ page }) => {
  // How far each line runs, sampled every frame from before the call.
  await page.evaluate(() => {
    const seen: Record<string, number[]> = ((window as any).__seen = {});
    const look = () => {
      const stage = (window as any).Konva.stages[0];
      for (const [kind, line] of [['arrow', stage.findOne('Arrow')], ['ink', stage.findOne('.stroke-group')]] as const) {
        const p = line?.points();
        if (p) (seen[kind] ??= []).push(p[p.length - 2] - p[0]);
      }
      requestAnimationFrame(look);
    };
    look();
  });
  await runBridge(page, 'draw', { items: ITEMS });
  const seen = () => page.evaluate(() => (window as any).__seen);
  for (const [kind, length] of [['arrow', 140], ['ink', 100]] as const) {
    await expect.poll(async () => (await seen())[kind]?.at(-1)).toBeCloseTo(length, 0);
    const runs: number[] = (await seen())[kind];
    expect(runs.some((run) => run > length * 0.05 && run < length * 0.95), kind).toBe(true);
    expect(runs.every((run, i) => i === 0 || run >= runs[i - 1] - 0.01), kind).toBe(true);
  }
});

test('one call is one undo, even while it is still appearing', async ({ page }) => {
  await runBridge(page, 'draw', { items: ITEMS });
  await page.evaluate(() => (window as any).__POWERNOTE_STORES__.history.getState().undo());
  const { nodes, strokes } = await doc(page);
  expect(nodes).toHaveLength(0);
  expect(strokes).toHaveLength(0);
});

test('a drawing can be continued, and drawn into a diagram', async ({ page }) => {
  const first = await runBridge(page, 'draw', { items: ITEMS });
  const second = await runBridge(page, 'draw', {
    drawingId: first.drawingId,
    items: [{ kind: 'circle', id: 'c', x: 520, y: 0, w: 60, h: 60 }, { kind: 'arrow', from: 'b', to: 'c' }],
  });
  expect(second.drawingId).toBe(first.drawingId);
  const { nodes } = await doc(page);
  expect(nodes.find((n: any) => n.id === second.ids[1]).data.startBinding.elementId).toBe(first.ids[1]);

  const diagram = await runBridge(page, 'create_diagram', { source: 'flowchart LR\nA[One] --> B[Two]', format: 'mermaid' });
  await runBridge(page, 'draw', { drawingId: diagram.diagramId, items: [{ kind: 'rect', x: 0, y: 300, label: 'Added' }] });
  const after = await doc(page);
  const frame = after.nodes.find((n: any) => n.id === diagram.diagramId);
  const added = after.nodes.at(-1);
  expect(added.groupId).toBe(frame.id);
  expect(frame.y + frame.height).toBeGreaterThanOrEqual(added.y + added.height);
});

test('a bad item draws nothing and says which one', async ({ page }) => {
  const error = await runBridgeExpectingError(page, 'draw', { items: [ITEMS[0], { kind: 'arrow', from: 'a', to: 'nowhere' }] });
  expect(error.code).toBe('BAD_PARAMS');
  expect(error.message).toContain('items[1]');
  expect((await doc(page)).nodes).toHaveLength(0);
});

test('a generated diagram draws its boxes, then the arrow between them', async ({ page }) => {
  const { diagramId } = await runBridge(page, 'create_diagram', { source: 'flowchart LR\nA[One] --> B[Two]', format: 'mermaid' });
  const ids = (await doc(page)).nodes
    .filter((n: any) => n.groupId === diagramId && n.type === 'shape')
    .sort((a: any, b: any) => (a.data.shapeType === 'arrow' ? 1 : 0) - (b.data.shapeType === 'arrow' ? 1 : 0) || a.x - b.x)
    .map((n: any) => n.id);
  expect(ids).toHaveLength(3);
  await expect.poll(async () => {
    const [frame, a, b, arrow] = await opacities(page, [diagramId, ...ids]);
    return frame > a && a > b && arrow === 0;
  }, { intervals: [20] }).toBe(true);
  await expect.poll(() => opacities(page, [diagramId, ...ids])).toEqual([1, 1, 1, 1]);
});

test('a drawing is one thing in its scroll: listed, moved with what is above, deleted by id', async ({ page }) => {
  const [first] = (await runBridge(page, 'list_pages')).pages;
  const above = await runBridge(page, 'append_block', { markdown: 'Above' });
  // Wider than its scroll on purpose: parts of it sit in the next band.
  const { drawingId, ids } = await runBridge(page, 'draw', {
    items: [...ITEMS, { kind: 'rect', id: 'far', x: 1000, y: 40, label: 'Far' }, { kind: 'text', x: 0, y: 160, text: 'Loose words' }],
  });
  expect(ids[0]).toBe(drawingId);

  const read = await runBridge(page, 'read_page', { pageId: first.pageId });
  expect(read.blocks.map((b: any) => b.markdown).join()).not.toContain('Loose words');
  expect(read.diagrams).toMatchObject([{ id: drawingId, format: 'drawing' }]);
  const detail = await runBridge(page, 'read_diagram', { diagramId: drawingId });
  expect(detail.members.map((m: any) => m.label)).toEqual(expect.arrayContaining(['A', 'B', 'Far', 'Loose words']));

  const spots = async () => {
    const { nodes, strokes } = await doc(page);
    return [...nodes.filter((n: any) => n.groupId === drawingId).map((n: any) => n.y), strokes[0].points[1]];
  };
  const before = await spots();
  await runBridge(page, 'update_block', { blockId: above.blockId, markdown: 'Above\n\n- one\n- two\n- three\n- four' });
  // The block measures itself again a moment later; wait for the settled layout.
  await expect.poll(async () => (await spots())[0] - before[0]).toBeGreaterThan(30);
  await page.waitForTimeout(200);
  const shifts = (await spots()).map((y, i) => Math.round(y - before[i]));
  expect(shifts[0]).toBeGreaterThan(30);
  expect(new Set(shifts).size).toBe(1);

  // A block placed after the drawing clears all of it, not just its first shape.
  const below = await runBridge(page, 'insert_block', { scrollId: read.scrolls[0].scrollId, after: drawingId, markdown: 'Below' });
  const placed = (await doc(page)).nodes.find((n: any) => n.id === below.blockId);
  expect(placed.y).toBeGreaterThan(Math.max(...(await spots())));

  await runBridge(page, 'move_block', { blockId: drawingId, index: 0 });
  const moved = await spots();
  expect(new Set(moved.map((y, i) => Math.round(y - before[i]))).size).toBe(1);
  expect(Math.max(...moved)).toBeLessThan((await doc(page)).nodes.find((n: any) => n.id === above.blockId).y);

  // Its origin follows it.
  await runBridge(page, 'draw', { drawingId, items: [{ kind: 'rect', id: 'late', x: 0, y: 0 }] });
  const { nodes } = await doc(page);
  expect(nodes.at(-1).y).toBeCloseTo(nodes.find((n: any) => n.id === drawingId).y, 0);

  await runBridge(page, 'delete_diagram', { diagramId: drawingId, confirm: true });
  const after = await doc(page);
  expect(after.nodes.filter((n: any) => n.groupId === drawingId)).toHaveLength(0);
  expect(after.strokes).toHaveLength(0);
});
