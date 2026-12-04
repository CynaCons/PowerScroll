/**
 * Test 262: Tab / Shift+Tab move exactly the selected list lines (REQ-TEXT-077)
 *
 * Covers: REQ-TEXT-077, REQ-TEXT-058
 *
 * The bug: outdenting lines past their siblings made the rows below them
 * children of the last outdented line, so the next Tab dragged those rows
 * deeper too and the list could not be restored without retyping lines.
 * A selection spanning two depths also outdented the shared parent row
 * instead of the selected lines.
 */
import { test, expect, type Page } from '@playwright/test';
import {
  activateTool, clickCanvas, editorSelection, editorValue, expectEditorValue, fillEditor,
  selectInEditor, textEditor, waitForCanvasReady,
} from '../helpers';

const START = '- Title\n  - A\n    - B\n    - C\n  - D\n    - E';

async function openEditor(page: Page) {
  await page.goto('/');
  await waitForCanvasReady(page);
  await activateTool(page, 'text');
  await clickCanvas(page, 300, 200);
  await textEditor(page).waitFor({ state: 'visible' });
}

/** Plain-text offset of the start of `line` (each row is one line of plain text). */
function lineStart(lines: string[], line: number): number {
  return lines.slice(0, line).reduce((sum, l) => sum + l.length + 1, 0);
}

/** Depth of every row as rendered: the number of <li> around each paragraph, minus one. */
async function depths(page: Page): Promise<number[]> {
  return textEditor(page).evaluate((root) =>
    Array.from(root.querySelectorAll('li > p')).map((p) => {
      let d = -1;
      for (let el: Element | null = p; el && el !== root; el = el.parentElement) if (el.tagName === 'LI') d++;
      return d;
    }));
}

test.describe('262 - Tab / Shift+Tab move exactly the selected lines (REQ-TEXT-077)', () => {
  test('typed list: select two lines, Shift+Tab to the left edge, Tab back restores the list', async ({ page }) => {
    await openEditor(page);
    // Typed the way a user builds it: Enter for a new row, Tab / Shift+Tab for its level.
    await page.keyboard.type('- Title');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.type('A');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.type('B');
    await page.keyboard.press('Enter');
    await page.keyboard.type('C');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.type('D');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await page.keyboard.type('E');
    await expectEditorValue(page, START);

    // Select B and C with the keyboard.
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Home');
    await page.keyboard.press('Shift+ArrowDown');
    await page.keyboard.press('Shift+End');

    await page.keyboard.press('Shift+Tab');
    await expectEditorValue(page, '- Title\n  - A\n  - B\n  - C\n  - D\n    - E');
    await page.keyboard.press('Shift+Tab');
    await expectEditorValue(page, '- Title\n  - A\n- B\n- C\n  - D\n    - E');

    // Before the fix D and E went one level deeper with every Tab from here.
    await page.keyboard.press('Tab');
    await expectEditorValue(page, '- Title\n  - A\n  - B\n  - C\n  - D\n    - E');
    await page.keyboard.press('Tab');
    await expectEditorValue(page, START);
    await expect.poll(() => editorSelection(page)).toEqual([8, 11]); // still exactly B..C
  });

  test('a selection across two depths moves those two lines, not their parent', async ({ page }) => {
    await openEditor(page);
    await fillEditor(page, START);
    const lines = ['Title', 'A', 'B', 'C', 'D', 'E'];
    await selectInEditor(page, lineStart(lines, 3), lineStart(lines, 4) + 1); // C .. D
    await textEditor(page).press('Shift+Tab');
    await expect.poll(() => depths(page)).toEqual([0, 1, 2, 1, 0, 1]);
    await textEditor(page).press('Tab');
    await expect.poll(() => depths(page)).toEqual([0, 1, 2, 2, 1, 1]);
  });

  test('a selection ending at the start of a line leaves that line alone', async ({ page }) => {
    await openEditor(page);
    await fillEditor(page, START);
    const lines = ['Title', 'A', 'B', 'C', 'D', 'E'];
    await selectInEditor(page, lineStart(lines, 2), lineStart(lines, 4)); // B, C and the start of D
    await textEditor(page).press('Shift+Tab');
    await expect.poll(() => depths(page)).toEqual([0, 1, 1, 1, 1, 2]);
  });

  test('Shift+Tab at the left edge changes nothing, and Tab still nests again afterwards', async ({ page }) => {
    await openEditor(page);
    await fillEditor(page, START);
    const lines = ['Title', 'A', 'B', 'C', 'D', 'E'];
    await selectInEditor(page, lineStart(lines, 1), lineStart(lines, 5) + 1); // A .. E
    for (let i = 0; i < 5; i++) await textEditor(page).press('Shift+Tab');
    await expect.poll(() => depths(page)).toEqual([0, 0, 0, 0, 0, 0]);
    await textEditor(page).press('Tab');
    await expect.poll(() => depths(page)).toEqual([0, 1, 1, 1, 1, 1]);
    await textEditor(page).press('Tab');
    await expect.poll(() => depths(page)).toEqual([0, 1, 2, 2, 2, 2]);
    await expect.poll(() => editorValue(page)).toContain('Title');
  });

  test('outdenting a parent alone brings its children out with it', async ({ page }) => {
    await openEditor(page);
    await fillEditor(page, START);
    const lines = ['Title', 'A', 'B', 'C', 'D', 'E'];
    await selectInEditor(page, lineStart(lines, 1) + 1); // caret in A
    await textEditor(page).press('Shift+Tab');
    await expect.poll(() => depths(page)).toEqual([0, 0, 1, 1, 1, 2]);
    // Selecting the parent with its children moves the group back as it was.
    await selectInEditor(page, lineStart(lines, 1), lineStart(lines, 3) + 1);
    await textEditor(page).press('Tab');
    await expect.poll(() => depths(page)).toEqual([0, 1, 2, 2, 1, 2]);
    await expectEditorValue(page, START);
  });

  test('mixed bullets, numbers and tasks keep their kind and restore after Shift+Tab, Tab', async ({ page }) => {
    await openEditor(page);
    const text = '1. One\n    - [ ] task\n    - [ ] task two\n2. Two\n    - bullet';
    await fillEditor(page, text);
    const lines = ['One', 'task', 'task two', 'Two', 'bullet'];
    await selectInEditor(page, lineStart(lines, 1), lineStart(lines, 2) + 2);
    await textEditor(page).press('Shift+Tab');
    await expectEditorValue(page, '1. One\n\n- [ ] task\n- [ ] task two\n\n1. Two\n    - bullet');
    await textEditor(page).press('Tab');
    await expectEditorValue(page, text);
  });

  test('stress: 80 random Tab / Shift+Tab on random selections match the line model', async ({ page }) => {
    await openEditor(page);
    const lines = Array.from({ length: 9 }, (_, i) => `row${i}`);
    await fillEditor(page, lines.map((l) => `- ${l}`).join('\n'));
    let model = lines.map(() => 0);
    let seed = 262;
    const rnd = (k: number) => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return Math.floor((seed / 2147483648) * k);
    };
    for (let step = 0; step < 80; step++) {
      const a = rnd(lines.length);
      const b = a + rnd(lines.length - a);
      const dir = rnd(3) === 0 ? -1 : 1; // more Tabs than Shift+Tabs so the list gets deep
      await selectInEditor(page, lineStart(lines, a) + rnd(2), lineStart(lines, b) + 1 + rnd(3));
      await textEditor(page).press(dir > 0 ? 'Tab' : 'Shift+Tab');
      // Selected lines move one level; on Shift+Tab the lines under them come out too.
      let prev = -1;
      const under: { depth: number; delta: number }[] = [];
      model = model.map((d, i) => {
        while (under.length && under[under.length - 1].depth >= d) under.pop();
        let delta = 0;
        if (i >= a && i <= b) delta = dir;
        else if (dir < 0 && under.length) delta = under[under.length - 1].delta;
        const next = Math.max(0, Math.min(d + delta, prev + 1));
        under.push({ depth: d, delta: next - d });
        prev = next;
        return next;
      });
      await expect.poll(() => depths(page), `step ${step}: lines ${a}..${b} ${dir > 0 ? 'Tab' : 'Shift+Tab'}`).toEqual(model);
    }
  });
});
