/**
 * Test 267: Opening a scroll from another page lands on that scroll
 * Covers: REQ-HIER-027
 *
 * A sidebar scroll click from a board (or plan) page used to land on the first
 * scroll: the board unmounts the canvas, so the camera was set on the store
 * while the freshly mounted stage still sat at the origin.
 */
import { test, expect } from '@playwright/test';
import { waitForCanvasReady } from '../helpers';

type PW = import('@playwright/test').Page;

const SCROLLS = 8;

/** Build a page with many filled scrolls, then add a board and open it. */
async function setUp(page: PW) {
  await page.goto('/');
  await waitForCanvasReady(page);
  const ids = await page.evaluate((count) => {
    const stores = (window as any).__POWERNOTE_STORES__;
    const ops = (window as any).__POWERNOTE_SCROLL_OPS__;
    const ws = stores.workspace.getState();
    const out: { id: string; column: number }[] = [];
    for (let i = 1; i <= count; i++) {
      const s = ops.createScroll(ws.activePageId, `Scroll ${i}`);
      out.push({ id: s.id, column: s.column });
    }
    const fresh = stores.workspace.getState();
    const p = fresh.workspace.sections
      .find((x: any) => x.id === fresh.activeSectionId)
      .pages.find((x: any) => x.id === fresh.activePageId);
    for (const s of p.scrolls) {
      for (let b = 0; b < 30; b++) {
        stores.canvas.getState().addNode({
          id: `blk-${s.column}-${b}`,
          type: 'text',
          x: 60 + s.column * 834,
          y: 80 + b * 60,
          width: 794,
          height: 40,
          layer: 4,
          data: { text: `Block ${b} of column ${s.column}`, fontSize: 16, fontFamily: 'Inter, system-ui, sans-serif', fontStyle: 'normal', fill: '#1a1a1a' },
        });
      }
    }
    return { scrolls: out, pageId: fresh.activePageId };
  }, SCROLLS);
  await page.getByTestId('nav-hierarchy').click();
  await page.getByTestId('add-board-btn').click();
  await expect(page.getByTestId('board-view')).toBeVisible();
  return ids;
}

/** The canvas x the middle of the visible stage is looking at. */
async function viewedColumn(page: PW): Promise<number> {
  return page.evaluate(() => {
    const stage = (window as any).Konva.stages.find((s: any) => s.container().isConnected);
    const scale = stage.scaleX();
    const midX = (stage.width() / 2 - stage.x()) / scale;
    return Math.floor((midX - 60) / 834);
  });
}

test.describe('267 - Open a scroll from another page (REQ-HIER-027)', () => {
  test('from a board, clicking the last scroll opens its page on that scroll', async ({ page }) => {
    const { scrolls } = await setUp(page);
    const last = scrolls[scrolls.length - 1];

    await page.getByTestId(`scroll-${last.id}`).click();
    await expect(page.getByTestId('canvas-container')).toBeVisible();
    await expect.poll(() => viewedColumn(page)).toBe(last.column);

    // The stage the reader sees and the camera the app keeps must agree, or
    // the first pan would jump.
    const agree = await page.evaluate(() => {
      const stage = (window as any).Konva.stages.find((s: any) => s.container().isConnected);
      const v = (window as any).__POWERNOTE_STORES__.canvas.getState().viewport;
      return Math.abs(stage.x() - v.x) < 1 && Math.abs(stage.y() - v.y) < 1;
    });
    expect(agree).toBe(true);
    await expect(page.getByTestId(`scroll-${last.id}`)).toHaveAttribute('data-active', 'true');
  });

  test('from a board, a middle scroll lands on that scroll too', async ({ page }) => {
    const { scrolls } = await setUp(page);
    const mid = scrolls[3];
    await page.getByTestId(`scroll-${mid.id}`).click();
    await expect.poll(() => viewedColumn(page)).toBe(mid.column);
  });
});
