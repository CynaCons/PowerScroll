/**
 * 273 — Live drawing (prototype): agents draw shape by shape
 *
 * Covers: REQ-AGENT-LIVE (prototype, no SRS row until the owner has tried it)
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
