/**
 * Generates site/demo-workspace.json, the notebook the hosted app opens with.
 *
 * It drives the real app through the agent bridge, so block heights, scroll
 * bands and diagram layouts are the app's own, not guessed. Board, plan and
 * whiteboard content has no bridge verb that places it freely, so it is written
 * into the workspace store directly.
 *
 *   npm run build:template
 *   npx vite preview --config vite.export.config.ts   (or any static server on dist-template/)
 *   node scripts/demo/build-demo-workspace.mjs http://localhost:4173/ site/demo-workspace.json
 */
import fs from 'node:fs';
import { chromium } from '@playwright/test';
import { buildBoard, DEMO_BASE } from './board.mjs';
import { PLAN_SOURCE } from './plan.mjs';
import { whiteboard, decisionsInk, circleHeading, tick } from './whiteboard.mjs';
import { incidentSequence, incidentStates, latencyChart, statusPageWireframe, systemOverview } from './diagrams.mjs';

const [url = 'http://localhost:4173/', out = 'site/demo-workspace.json'] = process.argv.slice(2);

const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1400, height: 880 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.goto(url);
await page.waitForFunction(() => window.__POWERNOTE_BRIDGE__ && window.__POWERNOTE_STORES__);

const call = async (cmd, params = {}) => {
  const result = await page.evaluate(([c, p]) => window.__POWERNOTE_BRIDGE__.runBridgeCommand(c, p), [cmd, params]);
  await page.waitForTimeout(60);
  return result;
};
const store = (fn, arg) => page.evaluate(fn, arg);

// ── Start from one empty section and page ─────────────────────────────────
const first = await store(() => {
  const S = window.__POWERNOTE_STORES__.workspace.getState();
  const section = S.workspace.sections[0];
  S.renameSection(section.id, 'Welcome');
  S.renamePage(section.id, section.pages[0].id, 'Start here');
  return { sectionId: section.id, pageId: section.pages[0].id, scrollId: section.pages[0].scrolls[0].id };
});
await call('rename_notebook', { filename: 'Welcome to PowerScroll' });
await call('set_background', { guideStyle: 'scroll' });

// Three scrolls side by side, sized so two fit a laptop screen at 100 %.
async function scrolls(pageId, firstScrollId, specs) {
  const ids = [];
  for (const [i, { title, width }] of specs.entries()) {
    const id = i === 0
      ? firstScrollId
      : (await call('create_scroll', { pageId, title })).scrollId;
    if (i === 0) await call('rename_scroll', { scrollId: id, title });
    await call('resize_scroll', { scrollId: id, width });
    ids.push(id);
  }
  return ids;
}
const append = (pageId, scrollId, markdown) => call('append_block', { pageId, scrollId, markdown });
const diagram = (pageId, scrollId, title, source) => call('create_diagram', { pageId, scrollId, title, source });

// ── Welcome › Start here ──────────────────────────────────────────────────
{
  const { pageId } = first;
  const [welcome, tour, agents] = await scrolls(pageId, first.scrollId, [
    { title: 'Welcome', width: 640 },
    { title: 'Try it', width: 560 },
    { title: 'Bring an agent', width: 560 },
  ]);

  await append(pageId, welcome, '# Welcome to PowerScroll\n\nA visual notebook that lives in **one HTML file** on your disk, with a board your AI agents work on while you watch.');
  await append(pageId, welcome, '## What this sample shows\n\nYou and a team of coding agents are building **Pulse**, a status page app. Every page in the sidebar (top left) is one part of that project.\n\n| Page | What it shows |\n|---|---|\n| **Pulse › Agent board** | Agents at work, one lane each |\n| **Pulse › Release plan** | A PLAN.md drawn as an iteration rail |\n| **Pulse › Product brief** | A spec beside an editable wireframe |\n| **Pulse › Architecture** | Diagrams drawn as shapes you can move |\n| **Pulse › Incident review** | A chart, tables, code and follow-ups |\n| **Pulse › Standups** | A scroll per day, ticked in ink |\n| **Pulse › Onboarding sketch** | An open whiteboard |');
  await append(pageId, welcome, '## Keep what you make\n\nPress **Ctrl+S**. The editor and everything in it are written to one HTML file. Open that file anywhere, offline, and it is still an editable notebook. Nothing here is sent to a server.');

  await append(pageId, tour, '## Five things to try\n\n- [ ] Double-click this text and edit the Markdown\n- [ ] Press **T**, then click an empty spot to add a block\n- [ ] Press **D** and draw; **E** switches to the eraser\n- [ ] Press **S** for shapes; draw an arrow between two of them\n- [ ] Drag the bar at the right of a scroll title to widen it\n\nTick the boxes as you go. **Ctrl+F** searches every page; **Ctrl+Z** undoes anything.');
  await append(pageId, tour, '## Diagrams you can edit\n\nThe diagram below was written as four lines of Mermaid. On the canvas it is ordinary shapes and arrows: move them or restyle them. Click the **Mermaid** badge on its frame to read the source and redraw it. PlantUML, SVG and draw.io work too: the drawings on **Architecture** and **Incident review** started as SVG.');
  await diagram(pageId, tour, 'One file, start to finish', 'flowchart LR\n  A[Write and draw] --> B[Press Ctrl+S]\n  B --> C[One HTML file]\n  C --> D[Open anywhere]');

  await append(pageId, agents, '## An agent in your notebook\n\nPowerScroll ships a local MCP server with every release. Start it on your machine:\n\n```\nnpx -y https://github.com/CynaCons/PowerScroll/releases/latest/download/powerscroll-mcp.tgz\n```\n\nThen turn on **Settings → Agent bridge**. Claude Code, Codex, Cursor or any MCP client can now read pages, write blocks, draw diagrams and work the board.');
  await append(pageId, agents, '## A first prompt\n\n> Read the Start here page of my PowerScroll notebook. In the Bring an agent scroll, write a three-step plan for my week and draw it as a Mermaid flowchart.\n\nAgent edits land on the same canvas, with the same undo history, as your own.');
  await append(pageId, agents, '## Agents on the board\n\nOn a board page, agents claim cards, tick checklists, leave notes and ask you questions. **Lanes** gives each agent a column: what it is on now at the top, what it finished underneath. **Needs me** shows what is waiting on you. See **Pulse › Agent board**.');
}

// ── Pulse ─────────────────────────────────────────────────────────────────
const pulse = await call('create_section', { title: 'Pulse' });

// Board and plan pages come first in the section.
await store(([sectionId, board, plan, base]) => {
  const S = window.__POWERNOTE_STORES__.workspace;
  S.getState().addBoardPage(sectionId, 'Agent board');
  let section = S.getState().workspace.sections.find((s) => s.id === sectionId);
  const boardPage = section.pages[section.pages.length - 1];
  S.getState().updateBoard(boardPage.id, () => board);
  S.getState().addPlanPage(sectionId, 'Release plan');
  section = S.getState().workspace.sections.find((s) => s.id === sectionId);
  const planPage = section.pages[section.pages.length - 1];
  S.getState().updatePlan(planPage.id, (p) => ({ ...p, source: plan, fileName: 'PLAN.md', readAt: base, fileModified: base }));
}, [pulse.sectionId, buildBoard(), PLAN_SOURCE, DEMO_BASE]);

/** A canvas page with named scrolls, minus the heading create_page would seed. */
async function canvasPage(title, specs) {
  const created = await call('create_page', { sectionId: pulse.sectionId, title, withHeading: false });
  const pageId = created.pageId;
  const firstScroll = (await call('list_scrolls', { pageId })).scrolls[0].scrollId;
  return [pageId, ...(await scrolls(pageId, firstScroll, specs))];
}

// Product brief
{
  const [pageId, brief, wire, scope] = await canvasPage('Product brief', [
    { title: 'Brief', width: 560 },
    { title: 'The public page', width: 640 },
    { title: 'Scope', width: 520 },
  ]);
  await append(pageId, brief, '# Pulse\n\nA status page a small team can set up in ten minutes and forget about, until the day it matters.');
  await append(pageId, brief, '## The problem\n\nWhen something breaks, customers find out first. They refresh the app, then open a support ticket, then post about it. The team learns about the outage from the tickets.');
  await append(pageId, brief, '## Who it is for\n\n- **Small product teams** (2 to 20 people) with no one on call full time\n- **Their customers**, who want one honest answer: is it them or is it me?\n- **Support**, who want a link to paste instead of writing the same reply forty times');
  await append(pageId, brief, '## The one number\n\nMinutes from the first failed check to a public update. Today that is **"whenever someone notices"**. Pulse makes it **under 2 minutes**, with no human in the loop.');

  await append(pageId, wire, '## What a visitor sees\n\nOne banner that says what is broken in plain words, one row per component, and the updates underneath. The wireframe is an SVG import: every bar and label is a shape you can drag.');
  await diagram(pageId, wire, 'Public status page, during an incident', statusPageWireframe());
  await append(pageId, wire, '## Rules for the banner\n\n1. Name the component, never an internal service\n2. Say what the visitor will notice ("arrive up to 4 min late")\n3. Say what still works\n4. No "we apologise for any inconvenience"');

  await append(pageId, scope, '## In scope for launch\n\n| Feature | Why |\n|---|---|\n| HTTP checks from 3 regions | One region can be the problem |\n| Automatic incidents | No human in the loop |\n| Slack and email | Where teams already are |\n| Custom domain | `status.yourapp.com` builds trust |');
  await append(pageId, scope, '## Not yet\n\n- SMS: costly, and teams asked for Slack first\n- Private pages behind a login\n- Translations\n\n> Every "not yet" is a card in the backlog, not a promise.');
  await append(pageId, scope, '## Pricing\n\n| Plan | Price | Limits |\n|---|---|---|\n| Free | 0 | 1 page, 5 checks |\n| Team | 12 / month | 10 pages, 100 checks |\n| Business | 49 / month | Unlimited, SSO |');
}

// Architecture
{
  const [pageId, overview, pipeline, decisions] = await canvasPage('Architecture', [
    { title: 'Overview', width: 640 },
    { title: 'Check pipeline', width: 640 },
    { title: 'Decisions', width: 540 },
  ]);
  await append(pageId, overview, '# Architecture\n\nWorkers probe from three regions, the engine decides, everything else follows from what it writes.');
  await diagram(pageId, overview, 'Pulse at a glance', systemOverview());
  await append(pageId, overview, '## Components\n\n- **Check workers** probe each URL every 30 s, one per region\n- **Incident engine** opens and closes incidents from probe results\n- **Notifier** sends Slack and email updates, at most one per 5 min\n- **Status page** is static HTML, rebuilt on every incident change, so it stays up when the app does not');

  await append(pageId, pipeline, '## From a failed probe to a message\n\nTwo failures in a row open an incident. Three passes in a row close it. The flapping guard stops a single timeout from paging anyone.');
  await diagram(pageId, pipeline, 'Opening and closing an incident', incidentSequence());
  await append(pageId, pipeline, '## Rules\n\n1. Two failures in a row open an incident\n2. Three passes in a row close it\n3. A region that fails alone marks the component **degraded**, not down\n4. Subscribers hear at most once every 5 minutes per incident');
  await append(pageId, pipeline, '```ts\n// engine/decide.ts\nexport function decide(history: Probe[]): Verdict {\n  const [a, b, c] = history.slice(-3);\n  if (!a?.ok && !b?.ok) return "open";\n  if (a?.ok && b?.ok && c?.ok) return "close";\n  return "hold";\n}\n```');

  await append(pageId, decisions, '## Decisions\n\n| # | Decision | Why |\n|---|---|---|\n| 1 | Postgres, no Redis | One thing to back up |\n| 2 | Static status page | Stays up when the app does not |\n| 3 | Probes from 3 regions | One region can be the problem |\n| 4 | No SMS at launch | Cost, and nobody asked |');
  await append(pageId, decisions, '## Error budget\n\nA 99.9 % monthly target leaves\n\n$$ (1 - 0.999) \\times 30 \\times 24 \\times 60 \\approx 43.2 \\text{ min} $$\n\nof downtime a month. The status page shows what is left of it.');
  await append(pageId, decisions, '## Open question\n\nShould a degraded region count against the budget? Leaning **no**: visitors in the other two regions are fine.');
}

// Incident review
{
  const [pageId, summary, happened, followups] = await canvasPage('Incident review', [
    { title: 'Summary', width: 540 },
    { title: 'What happened', width: 640 },
    { title: 'Follow-ups', width: 500 },
  ]);
  await append(pageId, summary, '# Pilot incident: webhooks delayed\n\nNorthwind, our first pilot team, had webhook deliveries run up to **4 minutes late** for about an hour after a deploy. Pulse caught it, opened the incident and posted the first update on its own. We wrote this review with them to learn what Pulse should do better. Blameless: it is about the system, not the people.');
  await append(pageId, summary, '## Impact\n\n| Measure | Value |\n|---|---|\n| Duration | 65 min |\n| Worst p95 delay | 245 s |\n| Deliveries late | 18 % |\n| Deliveries lost | 0 |\n| First public update | 1 min 52 s after the second failed check |');
  await append(pageId, summary, '## Timeline\n\n| Time | What happened |\n|---|---|\n| 13:50 | Queue worker deployed with a smaller batch size |\n| 14:05 | p95 delay passes 60 s; two failed checks |\n| 14:07 | Pulse opens the incident and posts **Investigating** |\n| 14:20 | Cause found; status set to **Identified** |\n| 14:50 | Rollback finished; **Monitoring** |\n| 15:10 | Three clean checks in a row; **Resolved** |');

  await diagram(pageId, happened, 'Delivery delay during the incident', latencyChart());
  await append(pageId, happened, '## Root cause\n\nThe deploy cut the queue batch size from 100 to 10 to make retries cheaper. At the afternoon peak, ten at a time could not keep up, and the backlog grew faster than it drained.\n\n```diff\n- QUEUE_BATCH_SIZE=100\n+ QUEUE_BATCH_SIZE=10\n```');
  await diagram(pageId, happened, 'How an incident moves', incidentStates());

  await append(pageId, followups, '## Follow-ups\n\n- [x] Northwind rolled back the batch size\n- [x] "What still works" line in the banner template (aider)\n- [ ] Delay checks: alert on slow, not only on down (gemini)\n- [ ] First update within 60 s instead of 2 min (gemini)\n- [ ] Ask the pilot team to rate each update (you)');
  await append(pageId, followups, '## What went well\n\n- The incident opened in under 2 minutes, with nobody watching\n- The banner said what visitors would notice, not what broke inside\n\n## What to change\n\n- An HTTP check only sees up or down: a slow queue looked healthy until a delay check was added by hand');
  await append(pageId, followups, '> The fastest update is the one nobody had to write.');
}

// Standups
{
  const [pageId, mon, wed, fri] = await canvasPage('Standups', [
    { title: 'Monday', width: 480 },
    { title: 'Wednesday', width: 480 },
    { title: 'Friday', width: 480 },
  ]);
  await append(pageId, mon, '## Done\n\n- Monorepo and CI (claude)\n- Incident model (claude)\n- Probes from three regions (gemini)');
  await append(pageId, mon, '## Next\n\n- Status page layout (aider)\n- Flapping guard (gemini)\n- Response-time chart (claude)');
  await append(pageId, mon, '> Keep every card small enough for one agent to finish in a sitting.');
  await append(pageId, wed, '## Done\n\n- Uptime checks with a flapping guard (gemini)\n- Status page layout with 90-day bars (aider)');
  await append(pageId, wed, '## Next\n\n- [x] Incident timeline (aider)\n- [ ] Response-time chart (claude)\n- [ ] Slack and email notifications (gemini)');
  await append(pageId, wed, '## Blocked\n\nNothing. The pilot team\'s webhook incident is written up in **Incident review**.');
  await append(pageId, fri, '## Today\n\n- Timeline almost done, relative times left\n- Slack messages work; email next\n- **Custom domains are blocked on me**: pick a DNS provider');
  await append(pageId, fri, '## For the demo on Monday\n\n1. Break the staging API on purpose\n2. Watch the incident open within two minutes\n3. Resolve it and check the Slack thread');
}

// Onboarding sketch: an open canvas, no guides.
{
  const created = await call('create_page', { sectionId: pulse.sectionId, title: 'Onboarding sketch', withHeading: false });
  await call('set_background', { pageId: created.pageId, scope: 'page', guideStyle: 'none' });
  const wb = whiteboard();
  await store(([pageId, nodes, strokes]) => {
    const S = window.__POWERNOTE_STORES__;
    const ws = S.workspace.getState().workspace;
    S.workspace.setState({
      workspace: {
        ...ws,
        sections: ws.sections.map((s) => ({
          ...s,
          pages: s.pages.map((p) => (p.id === pageId ? { ...p, nodes, strokes } : p)),
        })),
      },
    });
  }, [created.pageId, wb.nodes, wb.strokes]);
}

// create_section seeded an empty page; the section's own pages replace it.
await call('delete_page', { pageId: pulse.pageId, confirm: true });

// Back to Start here, flush, export.
await call('read_page', { pageId: first.pageId });
const workspace = await store(([sectionId, pageId]) => {
  const S = window.__POWERNOTE_STORES__;
  S.workspace.getState().setActivePage(sectionId, pageId);
  const ws = structuredClone(S.workspace.getState().workspace);
  // A board or plan page draws no canvas: whatever the canvas held when the
  // page was added (the Start here blocks) must not ride along in its nodes.
  for (const section of ws.sections) {
    for (const p of section.pages) {
      if (p.kind === 'board' || p.kind === 'plan') { p.nodes = []; p.strokes = []; }
    }
  }
  delete ws.id;
  ws.saveRevision = 0;
  return ws;
}, [first.sectionId, first.pageId]);

// Ink is added outside the browser: it needs the final block positions.
const arch = workspace.sections.flatMap((s) => s.pages).find((p) => p.title === 'Architecture');
const question = arch.nodes.find((n) => n.type === 'text' && n.data.text.startsWith('## Open question'));
arch.strokes = [...(arch.strokes ?? []), ...decisionsInk(question)];

const byTitle = (title) => workspace.sections.flatMap((s) => s.pages).find((p) => p.title === title);
const block = (p, start) => p.nodes.find((n) => n.type === 'text' && !n.groupId && n.data.text.startsWith(start));
const brief = byTitle('Product brief');
brief.strokes = [...(brief.strokes ?? []), ...circleHeading('brief-ink-loop', block(brief, '## The one number'), 178)];
const standups = byTitle('Standups');
standups.strokes = [
  ...(standups.strokes ?? []),
  ...tick('standup-ink-1', block(standups, '## Done\n\n- Monorepo'), 3),
  ...tick('standup-ink-2', block(standups, '## Done\n\n- Uptime'), 9),
];

fs.writeFileSync(out, JSON.stringify(workspace, null, 2) + '\n');
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`wrote ${out}`);
