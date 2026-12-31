/**
 * 277 — The default look of shapes, by hand and by an agent
 *
 * Covers: REQ-SHAPE-036, REQ-SHAPE-037, REQ-SHAPE-038, REQ-AGENT-087, REQ-DIAG-157
 */
import { test, expect, type Page } from '@playwright/test';
import { getCanvasStore, runBridge, stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

async function drag(page: Page, kind: string, from: [number, number], to: [number, number]) {
  await page.evaluate((shapeType) => {
    const tool = (window as any).__POWERNOTE_STORES__.tool.getState();
    tool.setShapeOptions({ shapeType });
    tool.setTool('shape');
  }, kind);
  const canvas = page.locator('[data-testid="canvas-container"] canvas').last();
  const base = { pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 1 };
  await canvas.dispatchEvent('pointerdown', { ...base, clientX: from[0], clientY: from[1] });
  await canvas.dispatchEvent('pointermove', { ...base, clientX: to[0], clientY: to[1] });
  await canvas.dispatchEvent('pointerup', { ...base, buttons: 0, clientX: to[0], clientY: to[1] });
  return (await getCanvasStore(page)).nodes.at(-1).data;
}

test.beforeEach(async ({ page }) => {
  await stubBridgeUrl(page);
  await page.goto('/');
  await waitForCanvasReady(page);
  await waitForBridgeReady(page);
});

test('a shape drawn by hand is a soft tint with rounded corners; an arrow is darker', async ({ page }) => {
  expect(await drag(page, 'rect', [400, 250], [520, 330])).toMatchObject({
    fill: '#EFF3F7', stroke: '#8696A5', strokeWidth: 1.5, cornerRadius: 12,
  });
  expect((await drag(page, 'diamond', [600, 250], [720, 330])).cornerRadius).toBeGreaterThan(0);
  expect((await drag(page, 'arrow', [420, 450], [560, 450])).stroke).toBe('#5B6975');
});

test('a shape drawn around others has no fill, unless a fill was chosen', async ({ page }) => {
  await drag(page, 'rect', [450, 280], [520, 330]);
  expect((await drag(page, 'rect', [420, 250], [600, 400])).fill).toBe('transparent');
  await page.evaluate(() => (window as any).__POWERNOTE_STORES__.tool.getState().setShapeOptions({ fill: '#FDF3DC' }));
  expect((await drag(page, 'circle', [400, 230], [640, 430])).fill).toBe('#FDF3DC');
});

test('agent arrows meet the outline and run straight when the shapes nearly line up', async ({ page }) => {
  const { ids } = await runBridge(page, 'draw', { items: [
    { kind: 'triangle', id: 't', x: 0, y: 0, w: 120, h: 90 },
    { kind: 'rect', id: 'r', x: 300, y: 38, w: 120, h: 60 },
    { kind: 'line', from: 't', to: 'r' },
    { kind: 'arrow', x: 0, y: 200, x2: 100, y2: 200, color: 'red' },
    { kind: 'text', x: 0, y: 220, text: 'exact', color: '#ff8800' },
  ] });
  const { nodes } = await getCanvasStore(page);
  const at = (i: number) => nodes.find((n: any) => n.id === ids[i]);
  const [tri, , line, red, text] = [0, 1, 2, 3, 4].map(at);
  // Centres are at y 60 and y 68: one level line at 64, starting on the slanted side.
  expect(line.height).toBeCloseTo(0, 5);
  expect(line.y - tri.y).toBeCloseTo(64, 5);
  expect(line.x - tri.x).toBeCloseTo(60 + (60 * 64) / 90, 5);
  expect(red.data.stroke).toBe('#CC4A3A');
  expect(text.data.fill).toBe('#ff8800');
});

test('generated diagrams: sockets sit on their ball and decisions hold their words', async ({ page }) => {
  await runBridge(page, 'create_diagram', { source: '@startuml\n[Shop] --> [Orders] : places\n@enduml' });
  let { nodes } = await getCanvasStore(page);
  const arc = nodes.find((n: any) => n.data.shapeType === 'arc');
  const ball = nodes.find((n: any) => n.data.shapeType === 'circle');
  const turn = (arc.data.rotation * Math.PI) / 180;
  const r = arc.width / 2;
  // The canvas turns a shape about its top-left corner.
  expect(arc.x + r * Math.cos(turn) - r * Math.sin(turn)).toBeCloseTo(ball.x + ball.width / 2, 3);
  expect(arc.y + r * Math.sin(turn) + r * Math.cos(turn)).toBeCloseTo(ball.y + ball.height / 2, 3);

  await runBridge(page, 'create_diagram', { source: '@startuml\n|A|\nstart\n:Look;\n|B|\nif (Within thirty days?) then (yes)\n:Pay;\nendif\nstop\n@enduml' });
  ({ nodes } = await getCanvasStore(page));
  const diamond = nodes.find((n: any) => n.data.shapeType === 'diamond');
  const words = nodes.find((n: any) => n.data.text === 'Within thirty days?');
  expect(diamond.width).toBeGreaterThan(words.width);
  // Into another lane an arrow turns once instead of running at a slant.
  const links = nodes.filter((n: any) => n.groupId === diamond.groupId && ['arrow', 'line'].includes(n.data.shapeType));
  expect(links.every((n: any) => n.width === 0 || n.height === 0)).toBe(true);
});
