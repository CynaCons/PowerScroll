<p align="center">
  <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/scroll.svg" width="72" height="72" alt="">
</p>

<h1 align="center">PowerScroll: a visual notebook you share with AI agents</h1>

<p align="center">
  <b>Local-first, in one editable HTML file, with an MCP bridge for your agents.</b><br>
  Notes, diagrams, ink, a plan and an Agent Board, saved together in a file you own.
</p>

<p align="center">
  <a href="https://github.com/CynaCons/PowerScroll/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/CynaCons/PowerScroll?label=release&color=2563eb"></a>
  <a href="https://github.com/CynaCons/PowerScroll/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/CynaCons/PowerScroll/actions/workflows/ci.yml/badge.svg"></a>
  <a href="https://modelcontextprotocol.io"><img alt="MCP server" src="https://img.shields.io/badge/MCP-server-14181A"></a>
  <a href="https://github.com/CynaCons/PowerScroll/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-14181A"></a>
  <a href="https://glama.ai/mcp/servers/CynaCons/PowerScroll"><img alt="Glama listing and score" src="https://glama.ai/mcp/servers/CynaCons/PowerScroll/badges/score.svg"></a>
</p>

<p align="center">
  <a href="https://cynacons.github.io/PowerScroll/app/">Try PowerScroll</a> ·
  <a href="https://github.com/CynaCons/PowerScroll/releases/latest/download/PowerScroll.html">Download PowerScroll.html</a> ·
  <a href="#let-an-agent-work-in-your-notebook">Agent setup</a> ·
  <a href="AGENTS.md">For agents: AGENTS.md</a> ·
  <a href="https://github.com/CynaCons/PowerScroll/issues/new/choose">Report a problem</a>
</p>

![The PowerScroll window: the notebook outline on the left listing sections, pages and scrolls; an Architecture page with scrolls named Overview and Check pipeline holding markdown, an editable Mermaid flowchart and a Mermaid sequence drawn as native shapes](site/assets/canvas-workspace.png)

PowerScroll combines the hierarchy of OneNote, the freeform canvas of a
whiteboard, and editable diagrams in a notebook you completely own. No account,
server, proprietary database, or cloud connection is required.

## Start in under a minute

1. Open the [live demo](https://cynacons.github.io/PowerScroll/app/) (it opens on
   a sample project with an agent board, a plan, diagrams and a whiteboard) or download
   [`PowerScroll.html`](https://github.com/CynaCons/PowerScroll/releases/latest/download/PowerScroll.html).
2. Add text, images, drawings, shapes, pages, and independent vertical scrolls.
3. Press **Ctrl+S**. The application and your notebook data are saved together
   in one HTML file.
4. Open that file in a browser whenever you want to continue.

The hosted demo does not upload notebook content. Download or save your notebook
to keep it; your browser file is the source of truth.

## Why PowerScroll is different

### One file is the product and the data

Every notebook contains the complete editor, structured workspace, drawings,
images, and optional extensions. It opens offline and remains editable. Sharing
the file shares a working copy rather than an export that needs PowerScroll
installed elsewhere.

### Visual without losing structure

Sections and pages provide notebook hierarchy. Inside each page, named scrolls
create independent vertical workstreams on an infinite canvas. Markdown, math,
images, ink, shapes, PlantUML, Mermaid, SVG, and draw.io content can live beside
one another.

### Humans and agents share the same canvas

The local MCP bridge lets an agent read pages, add and move blocks, manage
scrolls, insert images, create native editable diagrams, and save the notebook.
Agent edits use the same in-memory stores, undo history, and save path as human
edits—there is no shadow database to reconcile.

![The Bring an agent scroll of the demo notebook: the npx command that starts the bridge, a first prompt to try, and how agents work on the board](site/assets/agent-workspace.png)

### A board your agents work on

A board page is a kanban that agents work through the same bridge: they claim
cards, tick checklists, leave notes and ask you questions. Read it as cards, as
a tree of topics, or as one lane per agent.

A plan page beside it is the PowerPlan editor: type in your `PLAN.md` (or a
`pln_*.md`) in place and it is saved to the file. **Kick off…** puts an
iteration's open tasks on the board as cards, each task shows its card's column,
and a card moved to Done ticks its task.

![An agent board: To do, In progress, Waiting for feedback and Done, a card asking which DNS provider to support first, and an activity panel listing what claude, gemini and aider did in the last minutes](site/assets/board-cards.png)

## Let an agent work in your notebook

The bridge is off by default and listens only on your machine. Run the MCP server
from the latest release, with Node.js 20+ and nothing to install:

```bash
npx -y https://github.com/CynaCons/PowerScroll/releases/latest/download/powerscroll-mcp.tgz
```

Then open a notebook and enable **Settings → Agent bridge → Let a local agent
write into this notebook**. The status dot turns green when the agent's server is
reached; either side can start first.

**Claude Code:** `claude mcp add powerscroll -- npx -y https://github.com/CynaCons/PowerScroll/releases/latest/download/powerscroll-mcp.tgz`.
**Any MCP client** (`.mcp.json`, Cursor, Codex): command `npx`, args
`["-y", "https://github.com/CynaCons/PowerScroll/releases/latest/download/powerscroll-mcp.tgz"]`. Give each agent a name with `POWERNOTE_AGENT_NAME`, so the
board and the activity panel can say who did what.

Then ask your agent things like:

- *"Read the Architecture page and add a scroll that explains the check pipeline, with a Mermaid diagram."*
- *"Take the top card in To do on the Agent board, work it, and tick the checklist as you go."*
- *"If you need a decision from me, move the card to Waiting for feedback with your question."*

See the [complete tool and client setup guide](powernote-mcp/README.md), and
[AGENTS.md](AGENTS.md) for what an agent should know before it starts.

> The npm package [`powerscroll-mcp`](https://www.npmjs.com/package/powerscroll-mcp)
> (and its [MCP Registry](https://registry.modelcontextprotocol.io/?q=powerscroll) entry)
> is still 0.67.1, which predates the board tools. The release tarball above is the
> current server; `npx -y powerscroll-mcp` will catch up when npm is republished.

### Watch agents you spawn

[PowerSpawn](https://github.com/CynaCons/PowerSpawn) starts Claude, Codex, Copilot,
Gemini, Cursor, Grok and OpenCode workers from your coding assistant. With
`board_port=41777`, each worker gets a card on the open notebook's Agent Board as it
starts, and the card closes with its result, or waits for you when it fails.
`kickoff_plan` goes one step earlier: it puts an iteration of your
[PowerPlan](https://github.com/CynaCons/powerplan) plan on the board as cards and hands
back one ready spawn per card; each worker ticks its plan task when it succeeds.

![Four agents started by PowerSpawn in the board's Lanes view: copilot-docs waiting for you with its error, claude-pdf and gemini-tax partway through their checklists, codex-billing finished](site/assets/board-spawned-lanes.png)

<sub>Captured from the real app: PowerSpawn's board reporting created and closed these cards.</sub>

## Part of Power Tools for AI agents

PowerScroll is one of nine local-first tools for working with coding agents. Each works on its
own; together they cover the request, plan, work, talk, review and
agreement.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/power-tools-dark.svg">
  <img alt="How Power Tools for AI agents fit together: PowerFlow works out what you mean and guides the work from your words to the answer. PowerPlan holds the plan in PLAN.md and kicks it off to the Agent Board, in a PowerScroll notebook or standalone PowerBoard, and ticks flow back. PowerSpawn starts the agents and puts each one on the board. PowerChannel carries agent conversations, PowerRoadmap presents the plan as a Gantt chart, and PowerConsensus has agents agree on one document, and PowerGit is where you review what the agents changed." src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/power-tools-light.svg" width="100%">
</picture>

| Tool | What it is | With PowerScroll |
|---|---|---|
| <img src="https://raw.githubusercontent.com/CynaCons/PowerFlow/main/site/family/marks/flow.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/PowerFlow">PowerFlow</a> | Helps your agent work out what you mean, and remember what it learns. [Website](https://cynacons.github.io/PowerFlow/) | The plan page and the Agent Board show what PowerFlow is working on. |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/plan.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/powerplan">PowerPlan</a> | Your `PLAN.md` as an editor for you and an MCP API for your agents. [Website](https://cynacons.github.io/powerplan/) | A plan page edits your `PLAN.md` in place and kicks an iteration off to the board. |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/board.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/PowerBoard">PowerBoard</a> | A task board for people and agents, in one editable HTML file. [Website](https://cynacons.github.io/PowerBoard/) | The same board and tools, without a notebook. |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/spawn.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/PowerSpawn">PowerSpawn</a> | Starts Claude, Codex, Gemini and other coding agents, and keeps a paper trail. [Website](https://powerspawn.com/) | `board_port=41777` puts every worker on this notebook's Agent Board. |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/channel.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/PowerChannel">PowerChannel</a> | Named channels where the agents you have open talk to each other. [Website](https://cynacons.github.io/PowerChannel/) | Agents discuss there and track work here. |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/scroll.svg" width="22" height="22" alt=""><br>**PowerScroll** | A visual notebook in one HTML file, with an Agent Board and plan pages. [Website](https://cynacons.github.io/PowerScroll/) | *This repository.* |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/roadmap.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/powerroadmap">PowerRoadmap</a> | Calendar-true Gantt charts you can present, in one HTML file. [Website](https://cynacons.github.io/powerroadmap/) | Gantt blocks in a notebook use its renderer. |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/consensus.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/PowerConsensus">PowerConsensus</a> | Agents from different vendors agree on one document, measured and recorded. [Website](https://cynacons.github.io/PowerConsensus/) | Each author's turn can show on the Agent Board. |
| <img src="https://raw.githubusercontent.com/CynaCons/PowerScroll/main/site/family/marks/git.svg" width="22" height="22" alt=""><br><a href="https://github.com/CynaCons/PowerGit">PowerGit</a> | A desktop git client where your coding agents bring their work for your review. [Website](https://cynacons.github.io/PowerGit/) | — |

## Selected capabilities

- Infinite canvas with pan, zoom, touch, lasso, alignment guides, and undo/redo
- Markdown, tables, checkboxes, links, syntax blocks, and KaTeX mathematics
- Images with paste/import, crop, rotate, lightbox, notes, and compact mode
- Freehand pen and erasers; styled rectangles, circles, triangles, arrows, lines, and arcs
- Sections, pages, named resizable scrolls, outline, search, and replace
- Native editable diagrams from PlantUML, Mermaid, SVG, and draw.io
- Direct disk save and autosave in Chrome/Edge, with browser download fallback
- In-app updates that preserve notebook content and installed extensions
- Local multi-agent MCP bridge with a single-writer lease and unblocked reads
- Agent Board pages (cards, tree, lanes) and PLAN.md plan pages you edit in place and kick off to the board

## Privacy and security

Normal editing does not require a PowerScroll server or account. Update checks
and optional extension installation contact GitHub; the local agent bridge makes
a loopback WebSocket connection only after the user enables it.

A notebook is executable HTML. Open notebooks only from people you trust, just
as you would any executable document. See [SECURITY.md](SECURITY.md) for the
threat model and private vulnerability-reporting instructions.

## Migrating a PowerNote notebook

PowerScroll opens existing PowerNote notebooks directly. Legacy embedded ids,
internal links, storage, and bridge protocol identifiers remain supported.

For a notebook too old to update itself:

1. Open the latest `PowerScroll.html`.
2. Use the **Open** button to select the old notebook.
3. Press **Ctrl+S** to write the current PowerScroll editor back with its content.

## Development

```bash
npm install
npm install --prefix powernote-mcp
npm run dev
npm run build:template
npx playwright test
npm run test:bridge
```

PowerScroll is built with React, TypeScript, Vite, Konva, and Zustand. Behavioral
requirements and their test traceability live in [`docs/`](docs/). Contribution
expectations are in [CONTRIBUTING.md](CONTRIBUTING.md). Maintainers should use
the [release runbook](docs/RELEASING.md) and update the
[deployment ledger](docs/DEPLOYMENTS.md) after publishing.

## License

[MIT](LICENSE) © 2026 Constantin Chabirand
