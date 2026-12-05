/**
 * Test 266: an agent's block is as wide as the scroll it lands in.
 * Covers: REQ-SCROLL-046
 *
 * append_block used to give every block one A4 width, so a block appended to a
 * narrowed scroll ran across the gap into the next one.
 */
import { test, expect } from '@playwright/test';
import { preloadModule, runBridge, stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

test.describe('266 - Appended blocks fit their scroll (REQ-SCROLL-046)', () => {
  test.beforeEach(async ({ page }) => {
    await stubBridgeUrl(page);
    await page.goto('/');
    await waitForCanvasReady(page);
    await waitForBridgeReady(page);
    await preloadModule(page, '/src/utils/pageLayout.ts');
  });

  test('a narrowed scroll and a default scroll each get blocks of their own width', async ({ page }) => {
    const pageId = await page.evaluate(() => (window as any).__POWERNOTE_STORES__.workspace.getState().activePageId);
    const scrolls = await runBridge(page, 'list_scrolls', { pageId });
    const narrow = scrolls.scrolls[0].scrollId;
    const wide = (await runBridge(page, 'create_scroll', { pageId, title: 'Wide' })).scrollId;
    await runBridge(page, 'resize_scroll', { scrollId: narrow, width: 420 });

    const text = 'A paragraph long enough to wrap several times once the scroll is narrow, which is the case the old fixed width got wrong.';
    const a = await runBridge(page, 'append_block', { pageId, scrollId: narrow, markdown: text });
    const b = await runBridge(page, 'append_block', { pageId, scrollId: wide, markdown: text });

    const geometry = await page.evaluate(({ a, b }) => {
      const layout = (window as any).__mods['/src/utils/pageLayout.ts'];
      const S = (window as any).__POWERNOTE_STORES__;
      const page = S.workspace.getState().getActivePage();
      const node = (id: string) => S.canvas.getState().nodes.find((n: any) => n.id === id);
      const band = (col: number) => ({ left: layout.columnLeft(col, page.scrolls), width: layout.columnWidth(col, page.scrolls) });
      return { a: node(a), b: node(b), bandA: band(0), bandB: band(1), a4: layout.A4_WIDTH };
    }, { a: a.blockId, b: b.blockId });

    expect(geometry.a.width).toBe(420);
    expect(geometry.a.x + geometry.a.width).toBeLessThanOrEqual(geometry.bandA.left + geometry.bandA.width);
    expect(geometry.b.width).toBe(geometry.a4);
    // The narrow block wraps onto more lines, so it is taller.
    expect(geometry.a.height).toBeGreaterThan(geometry.b.height);
  });
});
