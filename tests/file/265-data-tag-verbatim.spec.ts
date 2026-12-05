/**
 * Test 265: the notebook text survives the data tag byte for byte.
 * Covers: REQ-FILE-034
 *
 * Saving and updating put the notebook into the page with String.replace and a
 * replacement STRING, so `$$` (display math) was written as `$`, and a note
 * holding `</script>` closed the data tag early and cut the notebook short.
 */
import { test, expect } from '@playwright/test';
import { preloadModule, waitForCanvasReady } from '../helpers';

const TRICKY = 'Budget: $$ (1 - 0.999) \\times 30 $$ and $x$, then $\' and $& and $1. A note about </script> tags. <b>kept</b>';

test.describe('265 - Data tag keeps the notebook verbatim (REQ-FILE-034)', () => {
  test('update and save both write $ patterns and </script> as typed, and read them back', async ({ page }) => {
    await page.goto('/');
    await waitForCanvasReady(page);
    await preloadModule(page, '/src/utils/updateChecker.ts');
    await preloadModule(page, '/src/utils/serialization.ts');

    const result = await page.evaluate(async (text) => {
      const upd = (window as any).__mods['/src/utils/updateChecker.ts'];
      const ser = (window as any).__mods['/src/utils/serialization.ts'];
      const S = (window as any).__POWERNOTE_STORES__;
      const ws = structuredClone(S.workspace.getState().workspace);
      ws.sections[0].pages[0].nodes = [{ id: 'tricky', type: 'text', x: 0, y: 0, width: 400, height: 40, layer: 3, data: { text, fontSize: 16, fontFamily: 'Inter', fontStyle: 'normal', fill: '#14181a' } }];
      const template = '<!DOCTYPE html><html><head><script id="powernote-data" type="application/json">{}</script></head><body><div id="root"></div></body></html>';
      const updated = upd.buildUpdatedHtml(template, ws);
      const saved = await ser.buildExportHtml(ws);
      const read = (html: string) => ser.extractDataFromHtml(html)?.sections[0].pages[0].nodes[0]?.data.text ?? null;
      return {
        updated: read(updated),
        saved: read(saved),
        updatedEndsClean: updated.endsWith('</html>'),
        tags: (updated.match(/<\/script>/g) ?? []).length,
      };
    }, TRICKY);

    expect(result.updated).toBe(TRICKY);
    expect(result.saved).toBe(TRICKY);
    expect(result.updatedEndsClean).toBe(true);
    expect(result.tags).toBe(1);
  });
});
