/**
 * Test 254: plan pages - a PLAN.md beside your boards, drawn by the PowerPlan editor.
 * Covers: REQ-PLAN-001, REQ-PLAN-002, REQ-PLAN-004, REQ-PLAN-005, REQ-PLAN-007, REQ-PLAN-008,
 *         REQ-PLAN-009, REQ-PLAN-010
 *
 * Owner request 2026-11-26: plans in PowerScroll as a page type like boards, drawn as the
 * iteration rail. The linked file is faked with a stand-in handle from showOpenFilePicker,
 * so the test can change its text and watch the page follow.
 */
import { expect, test } from '@playwright/test';
import { PLAN, addPlanPage, setFile, stubPicker } from './planFixtures';

test('Add plan makes a plan page with its own icon and no scrolls, and asks for a file', async ({ page }) => {
  await addPlanPage(page);
  await expect(page.getByTestId('plan-empty')).toBeVisible();
  await expect(page.getByTestId('plan-open-empty')).toBeVisible();
  const active = await page.evaluate(() => {
    const state = (window as any).__POWERNOTE_STORES__.workspace.getState();
    const p = state.workspace.sections.flatMap((s: any) => s.pages).find((x: any) => x.id === state.activePageId);
    return { kind: p.kind, scrolls: p.scrolls.length, source: p.plan.source };
  });
  expect(active).toEqual({ kind: 'plan', scrolls: 0, source: '' });
  await expect(page.locator('.konvajs-content')).toHaveCount(0);
});

test('a linked PLAN.md shows its units, iterations, the current checklist and the owner checks', async ({ page }) => {
  await stubPicker(page, PLAN);
  await addPlanPage(page);
  await page.getByTestId('plan-open').click();

  await expect(page.getByTestId('plan-title')).toHaveText('Demo');
  await expect(page.getByTestId('page-title').last()).toHaveText('Demo');
  await expect(page.getByTestId('plan-link')).toHaveText('PLAN.md · linked');
  const editor = page.getByTestId('plan-editor');
  await expect(editor.locator('[data-unitblock="v0.1"]')).toContainText('Foundations');
  await expect(editor.locator('[data-unitblock="v0.1"] .pp-unith')).toContainText('3/3 · 100 %');
  await expect(editor.locator('[data-unitblock="v0.2"] .pp-unith')).toContainText('1/4 · 25 %');

  // The current iteration is open, the others are collapsed (spec: cards collapsed except current).
  const current = editor.locator('[data-card="v0.2.0"]');
  await expect(current).toHaveClass(/is-open/);
  await expect(current.locator('.pp-badge')).toHaveText('current');
  await expect(current).toContainText('Find anything.');
  await expect(editor.locator('[data-card="v0.1.0"]')).not.toHaveClass(/is-open/);
  // The unversioned "## Current Status" header closes the major: its checkbox is no task.
  await expect(editor.locator('[data-card="v0.2.1"] .pp-num')).toHaveText('0/1');

  const rows = current.locator('.pp-row');
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0)).toHaveAttribute('data-done', 'true');
  await expect(rows.nth(0)).toContainText('sonnet');
  await expect(rows.nth(1)).toHaveAttribute('data-need', 'true');
  await expect(rows.nth(1)).toContainText('needs you');
  // An indented checkbox right under a task is its subtask (powerplan 0.12).
  await expect(rows.nth(3)).toHaveAttribute('data-depth', '1');
  await expect(current.locator('.pp-sum .pp-num')).toHaveText('1/3');

  await expect(page.getByTestId('plan-need')).toHaveText('1 needs you');
  await expect(editor.locator('.pp-backlog')).toContainText('Plugin system');

  // Another iteration opens in place.
  await editor.locator('[data-toggle="v0.1.0"] .pp-chev').click();
  await expect(editor.locator('[data-card="v0.1.0"]')).toContainText('App boots.');
});

test('the page follows the file as agents change it', async ({ page }) => {
  await stubPicker(page, PLAN);
  await addPlanPage(page);
  await page.getByTestId('plan-open').click();
  const head = page.getByTestId('plan-editor').locator('[data-card="v0.2.0"] .pp-sum .pp-num');
  await expect(head).toHaveText('1/3');

  await setFile(page, PLAN.replace('- [ ] Results panel', '- [x] Results panel').replace('- [ ] Owner request 2026-11-20', '- [x] Owner request 2026-11-20'));
  await expect(head).toHaveText('3/3', { timeout: 8000 });
  await expect(page.getByTestId('plan-need')).toHaveCount(0);
  const saved = await page.evaluate(() => {
    const state = (window as any).__POWERNOTE_STORES__.workspace.getState();
    const p = state.workspace.sections.flatMap((s: any) => s.pages).find((x: any) => x.id === state.activePageId);
    return p.plan.source as string;
  });
  expect(saved).toContain('- [x] Results panel');

  // An unchanged file is looked at but not read again, and never written by just looking.
  const reads = await page.evaluate(() => (window as any).__planFile.reads);
  await page.waitForTimeout(3500);
  const after = await page.evaluate(() => (window as any).__planFile.reads);
  expect(after - reads).toBeLessThanOrEqual(2);
  expect(await page.evaluate(() => (window as any).__planFile.writes)).toBe(0);

  // Permission lost: the page says so and Reconnect brings it back.
  await page.evaluate(() => { (window as any).__planFile.permission = 'prompt'; });
  await expect(page.getByTestId('plan-reconnect')).toBeVisible({ timeout: 8000 });
  await expect(page.getByTestId('plan-link')).toHaveText('PLAN.md · paused');
  await page.getByTestId('plan-reconnect').click();
  await expect(page.getByTestId('plan-link')).toHaveText('PLAN.md · linked');
});

test('without the File System Access API the file is read once as a snapshot', async ({ page }) => {
  await page.addInitScript(() => { delete (window as any).showOpenFilePicker; });
  await addPlanPage(page);
  await page.getByTestId('plan-file-input').setInputFiles({ name: 'PLAN.md', mimeType: 'text/markdown', buffer: Buffer.from(PLAN) });
  await expect(page.getByTestId('plan-link')).toHaveText('PLAN.md · snapshot');
  await expect(page.getByTestId('plan-editor').locator('[data-card="v0.2.0"]')).toHaveClass(/is-open/);
});

test('every unit shows, and the snapshot survives a page switch', async ({ page }) => {
  const majors = Array.from({ length: 8 }, (_, index) => `## v0.${index + 1} — Group ${index + 1}\n\n### v0.${index + 1}.0 — Step ${index + 1}\n- [x] done\n`).join('\n');
  await stubPicker(page, `# Long\n\n${majors}`);
  await addPlanPage(page);
  await page.getByTestId('plan-open').click();
  const editor = page.getByTestId('plan-editor');
  await expect(editor.locator('.pp-unitblock')).toHaveCount(8);
  await expect(editor.locator('.pp-unit')).toHaveCount(8);

  // Go to the canvas page and back: the plan still shows from the notebook copy.
  await page.getByTestId('page-title').first().click();
  await expect(page.getByTestId('plan-view')).toHaveCount(0);
  await page.getByTestId('page-title').last().click();
  await expect(page.getByTestId('plan-editor').locator('[data-unitblock="v0.8"]')).toBeVisible();
});

test('search finds plan iterations by task text and opens the iteration', async ({ page }) => {
  await stubPicker(page, PLAN);
  await addPlanPage(page);
  await page.getByTestId('plan-open').click();
  const editor = page.getByTestId('plan-editor');
  await expect(editor.locator('[data-card="v0.2.1"]')).not.toHaveClass(/is-open/);
  await page.keyboard.press('Control+Shift+F');
  await page.getByTestId('search-input').fill('PNG export');
  const result = page.getByTestId('search-result').first();
  await expect(result).toContainText('Plan v0.2.1');
  await result.click();
  await expect(page.getByTestId('plan-editor').locator('[data-card="v0.2.1"]')).toHaveClass(/is-open/);
});
