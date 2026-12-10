/** Shared by the plan page tests (T254, T268): a sample PLAN.md and a stand-in linked file. */
import { expect, type Page } from '@playwright/test';
import { waitForCanvasReady } from '../helpers';

export const PLAN = `# Demo - Implementation Plan

**Goal:** Ship the demo.

## v0.1 — Foundations

### v0.1.0 — Scaffold (COMPLETE)
**Goal:** App boots.
- [x] Vite app [agent: claude]
- [x] CI

### v0.1.1 — Docs (COMPLETE)
- [x] README

## v0.2 — Features

### v0.2.0 — Search (current) (ACTIVE)
**Goal:** Find anything.
- [x] Index pages [agent: sonnet]
- [ ] Owner request 2026-11-20: search inside boards
- [ ] Results panel [agent: sonnet]
  - [ ] indented lines are not tasks

### v0.2.1 — Export
- [ ] PNG export

## Current Status
- [ ] not a task, the major was closed by this header

## Backlog
- PDF export
- Plugin system
`;

export async function addPlanPage(page: Page) {
  await page.goto('/');
  await waitForCanvasReady(page);
  await page.getByTestId('nav-hierarchy').click();
  await page.getByTestId('add-plan-btn').first().click();
  await expect(page.getByTestId('plan-view')).toBeVisible();
}

/** Stand-in for showOpenFilePicker: one handle whose text the test can change. */
export async function stubPicker(page: Page, text: string) {
  await page.addInitScript((initial) => {
    const state = { text: initial, modified: 1_700_000_000_000, reads: 0, writes: 0, permission: 'granted' as PermissionState };
    (window as any).__planFile = state;
    const handle = {
      kind: 'file',
      name: 'PLAN.md',
      async getFile() {
        state.reads++;
        return new File([state.text], 'PLAN.md', { type: 'text/markdown', lastModified: state.modified });
      },
      async queryPermission() { return state.permission; },
      async requestPermission() { state.permission = 'granted'; return 'granted'; },
      async createWritable() {
        let buffer = '';
        return {
          async write(data: string) { buffer += data; },
          async close() { state.text = buffer; state.modified += 1000; state.writes++; },
        };
      },
    };
    (window as any).showOpenFilePicker = async () => [handle];
  }, text);
}

export const setFile = (page: Page, text: string) =>
  page.evaluate((next) => {
    const state = (window as any).__planFile;
    state.text = next;
    state.modified += 1000;
  }, text);

