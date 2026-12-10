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
import { whiteboard, decisionsInk } from './whiteboard.mjs';

const [url = 'http://localhost:4173/', out = 'site/demo-workspace.json'] = process.argv.slice(2);

const browser = await chromium.launch();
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
    { title: 'Welcome', width: 600 },
    { title: 'Try it', width: 560 },
    { title: 'Bring an agent', width: 560 },
  ]);

  await append(pageId, welcome, '# Welcome to PowerScroll\n\nA visual notebook that lives in **one HTML file** on your disk, with a board your AI agents can work on while you watch.');
  await append(pageId, welcome, '## What this sample shows\n\nYou and three coding agents are building **Pulse**, a status page app. Open the pages in the sidebar (top left) to see each part of PowerScroll at work.\n\n| Page | What it shows |\n|---|---|\n| **Start here** | Named scrolls, Markdown, a diagram |\n| **Pulse › Agent board** | Cards, a tree and lanes for agents |\n| **Pulse › Release plan** | A PLAN.md drawn as an iteration rail |\n| **Pulse › Architecture** | Diagrams that stay editable |\n| **Pulse › Standups** | A scroll per day, ink notes |\n| **Pulse › Onboarding sketch** | An open whiteboard |');
  await append(pageId, welcome, '## Keep what you make\n\nPress **Ctrl+S**. The editor and everything in it are written to one HTML file. Open that file anywhere, offline, and it is still an editable notebook. Nothing here is sent to a server.');

  await append(pageId, tour, '## Five things to try\n\n- [ ] Double-click this text and edit the Markdown\n- [ ] Press **T**, then click an empty spot to add a block\n- [ ] Press **D** and draw; **E** switches to the eraser\n- [ ] Press **S** for shapes; draw an arrow between two of them\n- [ ] Drag the bar at the right of a scroll title to widen it\n\nTick the boxes as you go. **Ctrl+F** searches every page; **Ctrl+Z** undoes anything.');
  await append(pageId, tour, '## Diagrams you can edit\n\nThe diagram below was written as four lines of Mermaid. On the canvas it is ordinary shapes and arrows: move them or restyle them. Click the **Mermaid** badge on its frame to read the source and redraw it. PlantUML, SVG and draw.io work too.');
  await diagram(pageId, tour, 'One file, start to finish', 'flowchart LR\n  A[Write and draw] --> B[Press Ctrl+S]\n  B --> C[One HTML file]\n  C --> D[Open anywhere]');

  await append(pageId, agents, '## An agent in your notebook\n\nPowerScroll ships a local MCP server with every release. Start it on your machine:\n\n```\nnpx -y https://github.com/CynaCons/PowerScroll/releases/latest/download/powerscroll-mcp.tgz\n```\n\nThen turn on **Settings → Agent bridge**. Claude Code, Codex, Cursor or any MCP client can now read pages, write blocks, draw diagrams and work the board.');
  await append(pageId, agents, '## A first prompt\n\n> Read the Start here page of my PowerScroll notebook. In the Bring an agent scroll, write a three-step plan for my week and draw it as a Mermaid flowchart.\n\nAgent edits land on the same canvas, with the same undo history, as your own.');
  await append(pageId, agents, '## Agents on the board\n\nOn a board page, agents claim cards, tick checklists, leave notes and ask you questions. The **Needs me** filter shows what is waiting on you. See **Pulse › Agent board**.');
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

// Architecture
{
  const created = await call('create_page', { sectionId: pulse.sectionId, title: 'Architecture', withHeading: false });
  const pageId = created.pageId;
  const firstScroll = (await call('list_scrolls', { pageId })).scrolls[0].scrollId;
  const [overview, pipeline, decisions] = await scrolls(pageId, firstScroll, [
    { title: 'Overview', width: 600 },
    { title: 'Check pipeline', width: 600 },
    { title: 'Decisions', width: 560 },
  ]);
  await append(pageId, overview, '# Architecture\n\nThree processes and one database. Workers probe, the engine decides, the web app shows.');
  await append(pageId, overview, '## Components\n\n- **Check workers** probe each URL every 30 s from three regions\n- **Incident engine** opens and closes incidents from probe results\n- **Notifier** sends Slack and email updates to subscribers\n- **Status page** is static HTML, rebuilt on every incident change');
  await diagram(pageId, overview, 'Pulse at a glance', 'flowchart LR\n  W[Check workers] --> E[Incident engine]\n  E --> D[Postgres]\n  D --> P[Status page]');

  await append(pageId, pipeline, '## From a failed probe to a message\n\nTwo failures in a row open an incident. The flapping guard stops a single timeout from paging anyone.');
  await diagram(pageId, pipeline, 'Opening an incident', 'sequenceDiagram\n  participant W as Worker\n  participant E as Engine\n  participant N as Notifier\n  participant S as Subscriber\n  W->>E: 2 failures\n  E->>N: opened\n  N->>S: message');
  await append(pageId, pipeline, '## Rules\n\n1. Two failures in a row open an incident\n2. Three passes in a row close it\n3. A region that fails alone marks the component **degraded**, not down\n4. Subscribers hear at most once every 5 minutes per incident');

  await append(pageId, decisions, '## Decisions\n\n| # | Decision | Why |\n|---|---|---|\n| 1 | Postgres, no Redis | One thing to back up |\n| 2 | Static status page | Stays up when the app does not |\n| 3 | Probes from 3 regions | One region can be the problem |');
  await append(pageId, decisions, '## Error budget\n\nA 99.9 % monthly target leaves\n\n$$ (1 - 0.999) \\times 30 \\times 24 \\times 60 \\approx 43.2 \\text{ min} $$\n\nof downtime a month. The status page shows what is left of it.');
  await append(pageId, decisions, '## Open question\n\nShould a degraded region count against the budget? Leaning **no**: visitors in the other two regions are fine.');
}

// Standups
{
  const created = await call('create_page', { sectionId: pulse.sectionId, title: 'Standups', withHeading: false });
  const pageId = created.pageId;
  const firstScroll = (await call('list_scrolls', { pageId })).scrolls[0].scrollId;
  const [mon, wed, fri] = await scrolls(pageId, firstScroll, [
    { title: 'Monday 1 Dec', width: 480 },
    { title: 'Wednesday 3 Dec', width: 480 },
    { title: 'Friday 5 Dec', width: 480 },
  ]);
  await append(pageId, mon, '## Done\n\n- Monorepo and CI (claude)\n- Incident model (claude)\n\n## Next\n\n- Probes from three regions (gemini)\n- Status page layout (aider)');
  await append(pageId, mon, '> Keep every card small enough for one agent to finish in a sitting.');
  await append(pageId, wed, '## Done\n\n- Uptime checks with a flapping guard (gemini)\n- Status page layout (aider)\n\n## Next\n\n- [x] Incident timeline (aider)\n- [ ] Response-time chart (claude)\n- [ ] Notifications (gemini)');
  await append(pageId, wed, '## Pricing draft\n\n| Plan | Price | Limits |\n|---|---|---|\n| Free | 0 | 1 page, 5 checks |\n| Team | 12 / month | 10 pages, 100 checks |');
  await append(pageId, fri, '## Today\n\n- Timeline almost done, relative times left\n- Slack messages work; email next\n- **Custom domains are blocked on me**: pick a DNS provider');
  await append(pageId, fri, '## For the demo on Monday\n\n1. Break the staging API on purpose\n2. Watch the incident open within a minute\n3. Resolve it and check the Slack thread');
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
  delete ws.id;
  ws.saveRevision = 0;
  return ws;
}, [first.sectionId, first.pageId]);

// Ink is added outside the browser: it needs the final block positions.
const arch = workspace.sections.flatMap((s) => s.pages).find((p) => p.title === 'Architecture');
const question = arch.nodes.find((n) => n.type === 'text' && n.data.text.startsWith('## Open question'));
arch.strokes = [...(arch.strokes ?? []), ...decisionsInk(question)];

fs.writeFileSync(out, JSON.stringify(workspace, null, 2) + '\n');
await browser.close();
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`wrote ${out}`);
