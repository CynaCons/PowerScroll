/**
 * Test 268: plan pages edit the plan in place, kick it off to the Agent Board, and follow the board.
 * Covers: REQ-PLAN-010, REQ-PLAN-011, REQ-PLAN-012, REQ-PLAN-013, REQ-PLAN-014, REQ-PLAN-015, REQ-PLAN-016
 *
 * Owner request 2026-12-10: the PowerPlan editor (type in place, like PowerScroll's text editor) as the
 * plan page, and PowerPlan, the Agent Board and PowerSpawn linked: kick-off loads a plan's tasks onto the
 * board, agents work the cards, and the plan reflects it.
 */
import { expect, test, type Page } from '@playwright/test';
import { PLAN, addPlanPage, setFile, stubPicker } from './planFixtures';

const fileText = (page: Page) => page.evaluate(() => (window as any).__planFile.text as string);
const diff = (a: string, b: string) => {
  const A = a.split('\n'), B = b.split('\n');
  return Array.from({ length: Math.max(A.length, B.length) }, (_, i) => i).filter((i) => A[i] !== B[i]);
};

async function openLinked(page: Page, text = PLAN) {
  await stubPicker(page, text);
  await addPlanPage(page);
  await page.getByTestId('plan-open').click();
  await expect(page.getByTestId('plan-editor').locator('[data-card="v0.2.0"]')).toHaveClass(/is-open/);
}

const row = (page: Page, i: number) => page.getByTestId('plan-editor').locator('[data-card="v0.2.0"] .pp-row').nth(i);

test('typing edits the linked file in place, touching only the lines that changed', async ({ page }) => {
  await openLinked(page);
  await row(page, 2).locator('.pp-text').click();
  await page.keyboard.press('End');
  await page.keyboard.type(' and filters');
  await expect.poll(() => fileText(page)).toContain('- [ ] Results panel and filters [agent: sonnet]');
  expect(diff(PLAN, await fileText(page))).toHaveLength(1);

  // Enter makes a new row below, Tab makes it a subtask, Ctrl+Enter ticks it.
  await page.keyboard.press('Enter');
  await page.keyboard.type('Keyboard navigation');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Control+Enter');
  await expect.poll(() => fileText(page)).toContain('- [ ] Results panel and filters [agent: sonnet]\n  - [x] Keyboard navigation\n  - [ ] indented lines are not tasks');
  await expect(page.getByTestId('plan-link')).toHaveText('PLAN.md · linked');

  // Undo takes the tick back; the box on a task ticks it.
  await page.keyboard.press('Control+z');
  await expect.poll(() => fileText(page)).toContain('  - [ ] Keyboard navigation');
  await row(page, 1).locator('.pp-box').click();
  await expect.poll(() => fileText(page)).toContain('- [x] Owner request 2026-11-20: search inside boards');

  // Titles and goals are edited in place too.
  const goal = page.getByTestId('plan-editor').locator('[data-card="v0.2.0"] [data-edit="goal"]');
  await goal.click();
  await page.keyboard.press('End');
  await page.keyboard.type(' Fast.');
  await page.keyboard.press('Enter');
  await expect.poll(() => fileText(page)).toContain('**Goal:** Find anything. Fast.');
  const text = await fileText(page);
  expect(text).toContain('### v0.2.0 — Search (current) (ACTIVE)');
  expect(text).toContain('## Current Status\n- [ ] not a task, the major was closed by this header');
});

test('an agent writing the file at the same time is merged, not overwritten', async ({ page }) => {
  await openLinked(page);
  await row(page, 2).locator('.pp-text').click();
  await page.keyboard.press('End');
  // The agent adds a task at the top of the iteration while the owner is typing further down.
  await setFile(page, PLAN.replace('**Goal:** Find anything.\n', '**Goal:** Find anything.\n- [ ] Agent task [agent: codex]\n'));
  await page.keyboard.type(' v2');
  await expect.poll(() => fileText(page)).toContain('- [ ] Results panel v2 [agent: sonnet]');
  const text = await fileText(page);
  expect(text).toContain('- [ ] Agent task [agent: codex]\n- [x] Index pages');
  await expect(row(page, 0)).toContainText('Agent task', { timeout: 8000 });
});

test('the Run by agent is written under the plan goal', async ({ page }) => {
  await openLinked(page);
  const editor = page.getByTestId('plan-editor');
  await editor.locator('[data-runby]').click();
  await editor.locator('.pp-runin').fill('not valid');
  await expect(editor.locator('.pp-hint.is-bad')).toBeVisible();
  await editor.locator('.pp-runin').fill('codex-5.3');
  await page.keyboard.press('Enter');
  await expect.poll(() => fileText(page)).toContain('**Goal:** Ship the demo.\n**Agent:** codex-5.3\n');
});

test('kick-off puts one card per task on a board, and the plan follows the board', async ({ page }) => {
  await openLinked(page);
  const editor = page.getByTestId('plan-editor');
  await editor.locator('[data-kickoff]').click();
  const dialog = editor.locator('.pp-dlg');
  await expect(dialog).toContainText('v0.2.0');
  await expect(dialog.locator('.pp-prev li')).toHaveCount(3);
  await expect(dialog.locator('.pp-prev li').nth(1)).toContainText('Waiting on you');
  await dialog.locator('[data-kickgo]').click();
  await expect(dialog).toContainText('3 cards added to');
  await expect(dialog.locator('[data-copy]')).toContainText('plan_task=3');
  await dialog.locator('[data-kickclose]').first().click();

  const cards = await page.evaluate(() => {
    const state = (window as any).__POWERNOTE_STORES__.workspace.getState();
    const board = state.workspace.sections.flatMap((s: any) => s.pages).find((p: any) => p.kind === 'board');
    return { id: board.id, title: board.title, cards: board.board.cards.map((c: any) => ({
      number: c.number, title: c.title, column: c.column, labels: c.labels, assignee: c.assignee ?? null,
      checklist: c.checklist.map((x: any) => [x.text, x.done]), marker: c.description.split('\n').pop() })).sort((a: any, b: any) => a.number - b.number) };
  });
  expect(cards.title).toBe('v0.2.0 Search');
  expect(cards.cards).toEqual([
    { number: 1, title: 'Index pages', column: 'done', labels: ['v0.2.0', 'plan'], assignee: 'sonnet', checklist: [], marker: 'PowerPlan: PLAN.md · v0.2.0 · task 1' },
    { number: 2, title: 'Owner request 2026-11-20: search inside boards', column: 'waiting', labels: ['v0.2.0', 'plan'], assignee: null, checklist: [], marker: 'PowerPlan: PLAN.md · v0.2.0 · task 2' },
    { number: 3, title: 'Results panel', column: 'todo', labels: ['v0.2.0', 'plan'], assignee: 'sonnet', checklist: [['indented lines are not tasks', false]], marker: 'PowerPlan: PLAN.md · v0.2.0 · task 3' },
  ]);
  await expect(row(page, 2).locator('.pp-bc')).toContainText('#3To do');
  await expect(editor.getByTestId('pp-linked')).toContainText('3 cards');

  // An agent finishes card #3 on the board: its task is ticked in the file, with the agent's tag kept.
  await page.evaluate(async (boardId) => {
    await (window as any).__POWERNOTE_BRIDGE__.runBridgeCommand('card_move', { actor: 'sonnet', boardId, card: 3, to: 'done' });
  }, cards.id);
  await expect.poll(() => fileText(page)).toContain('- [x] Results panel [agent: sonnet]');
  await expect(row(page, 2).locator('.pp-bc')).toContainText('Done');

  // Ticking a task in the plan moves its card to Done.
  await row(page, 1).locator('.pp-box').click();
  await expect.poll(() => page.evaluate((boardId) => {
    const state = (window as any).__POWERNOTE_STORES__.workspace.getState();
    const board = state.workspace.sections.flatMap((s: any) => s.pages).find((p: any) => p.id === boardId);
    return board.board.cards.find((c: any) => c.number === 2).column;
  }, cards.id)).toBe('done');

  // v0.2.0 is done now, so kick-off offers the next iteration; kicking v0.2.0 off again adds nothing.
  await editor.locator('[data-kickoff]').click();
  await expect(editor.locator('[data-kickit]')).toHaveValue('v0.2.1');
  await editor.locator('[data-kickit]').selectOption('v0.2.0');
  await expect(editor.locator('[data-kickgo]')).toHaveText('All tasks are on the board');
});

test('a file without iterations opens read-only', async ({ page }) => {
  await stubPicker(page, '# Notes\n\n- [ ] just a list\n');
  await addPlanPage(page);
  await page.getByTestId('plan-open').click();
  const editor = page.getByTestId('plan-editor');
  await expect(editor.locator('.pp-tidy')).toContainText('Read-only outline');
  await expect(editor.locator('[data-kickoff]')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__planFile.writes)).toBe(0);
});
