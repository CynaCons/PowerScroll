/**
 * Test 272: The hosted demo shows the agent Lanes at work
 * Covers: REQ-FILE-035
 *
 * The live app's Agent board is the showcase for Lanes: a busy team, one agent
 * waiting on you, trails of ticked sub-tasks, an idle lane that folds to a
 * strip and agents folded as inactive. This runs the real lane model on the
 * board in site/demo-workspace.json at the moment the Pages clock puts it
 * (latest change 90 s ago), and checks the Pages build opens it in Lanes.
 */
import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { preloadModule, waitForCanvasReady } from '../helpers';

const DEMO = JSON.parse(fs.readFileSync(path.resolve('site/demo-workspace.json'), 'utf8'));
const board = DEMO.sections.flatMap((s: any) => s.pages).find((p: any) => p.title === 'Agent board').board;

test('272 - the demo board shows a busy team in Lanes, with trails, and opens in Lanes', async ({ page }) => {
  await page.goto('/');
  await waitForCanvasReady(page);
  await preloadModule(page, '/src/board/agentLanes.ts');
  const lanes = await page.evaluate((data) => {
    const model = (window as any).__mods['/src/board/agentLanes.ts'];
    const now = Math.max(...data.events.map((e: any) => e.at)) + 90_000;
    const all = model.agentLanes({ cards: data.cards, events: data.events, actors: {}, connected: [], left: {}, now });
    const scoped = model.scopeLanes(all, { activeSince: now - 24 * 60 * 60_000, connected: [] });
    const shown = scoped.shown as any[];
    return {
      total: all.length,
      inactive: scoped.inactive.length,
      shown: shown.map((l: any) => ({
        name: l.name,
        status: l.status,
        steps: l.trail.filter((t: any) => t.kind === 'step').length,
        cards: l.trail.filter((t: any) => t.kind === 'card').length,
        idleFor: l.trail.length ? now - l.trail[0].at : Infinity,
      })),
    };
  }, board);

  const by = (status: string) => lanes.shown.filter((l: any) => l.status === status);
  // At least eight agents on screen and some folded as inactive.
  expect(lanes.shown.length).toBeGreaterThanOrEqual(8);
  expect(lanes.inactive).toBeGreaterThanOrEqual(2);
  // One waits on you, several work, one has gone quiet on its card.
  expect(by('needs').length).toBe(1);
  expect(by('working').length).toBeGreaterThanOrEqual(4);
  expect(by('quiet').length).toBeGreaterThanOrEqual(1);
  // Idle: one finished more than 10 min ago (a strip), one just finished (stays open).
  const idle = by('idle');
  expect(idle.some((l: any) => l.idleFor > 10 * 60_000)).toBe(true);
  expect(idle.some((l: any) => l.idleFor <= 10 * 60_000)).toBe(true);
  // Every lane has a trail with ticked sub-tasks, and the long ones run past ten entries.
  for (const lane of lanes.shown) expect(lane.steps, lane.name).toBeGreaterThan(0);
  expect(lanes.shown.filter((l: any) => l.steps + l.cards >= 10).length).toBeGreaterThanOrEqual(3);

  // The Pages build opens the Agent board in Lanes unless the visitor chose a view.
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'demo-')), 'index.html');
  const template = path.join(path.dirname(out), 'template.html');
  fs.writeFileSync(template, '<html><head></head><body></body></html>');
  execFileSync('node', ['scripts/build-pages-demo.mjs', template, 'site/demo-workspace.json', out]);
  const html = fs.readFileSync(out, 'utf8');
  expect(html).toContain("if (!localStorage.getItem('powerscroll-board-view')) localStorage.setItem('powerscroll-board-view', 'lanes')");
});
