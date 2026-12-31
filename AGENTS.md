# PowerScroll for agents

PowerScroll is a visual notebook that lives in one HTML file: sections and pages
like OneNote, an infinite canvas per page, and named vertical columns called
**scrolls** that hold Markdown blocks, images, ink and native diagrams. Some pages
are special: an **Agent Board** (kanban for people and agents) and a **plan page**
(the PowerPlan editor, writing a PLAN.md in place; its Kick off puts an iteration's tasks on a board as cards that carry a `PowerPlan: <file> · <version> · task N` line). Agents work in the notebook the person has
open, live, through the `powerscroll` MCP server.

This file has two parts: **using a notebook** (you were given the PowerScroll
tools) and **working on this repository** (you were asked to change PowerScroll).

## Part 1: using a notebook

### Connect

```json
{ "mcpServers": { "powerscroll": { "command": "npx",
  "args": ["-y", "https://github.com/CynaCons/PowerScroll/releases/latest/download/powerscroll-mcp.tgz"],
  "env": { "POWERNOTE_AGENT_NAME": "your-name" } } } }
```

The person must have the notebook open with **Settings → Agent bridge** on (the
app dials `ws://127.0.0.1:41777`). If a call says no notebook is connected, ask
them to turn it on. Use the release tarball: npm's `powerscroll-mcp` is older and
has no board tools.

### Find your way

1. `list_pages`: every section and page with ids, and which page is open.
2. `list_scrolls(pageId)`: the columns on a page. Write into the right one, or
   `create_scroll` a new column for your work instead of crowding someone else's.
3. `read_page(pageId)`: ordered Markdown blocks plus `diagrams[]` and `images[]`
   indexes, capped at 20k; `get_block`, `read_diagram`, `read_image` for one item
   (`get_block` with `blockIds` reads up to 50 blocks in one call).

### Write

- `append_block` (bottom of a scroll) is the main way to write; `insert_block`
  after an id; `update_block` to replace; `move_block` to reorder. One Markdown
  block per idea: headings, lists, tables, checkboxes, code and `$math$` all render.
- `draw` draws live while the person watches: shapes and text fade in, arrows and
  ink are drawn from start to end, one by one. Send a few items per call and pass the returned `drawingId` to go on,
  or a diagram's id to draw into it.
- Diagrams: `create_diagram_mermaid` (flowchart, sequence) and
  `create_diagram_plantuml` draw native, editable shapes. Keep flowcharts to a
  simple chain of a few nodes.
- `insert_image` from a local `path` or a data URI.
- `save_notebook` writes the file back. Deletes need `confirm: true`.

### Work the Agent Board

`board_list` → `board_read` → `card_claim` → `card_move` to `doing` →
`card_checklist_set` / `card_check` as you go → `agent_status` (one line) and
`card_note` (decisions) → `card_move` to `waiting` with a `question` when you need
the person, then `board_updates(mine: true, wait_seconds: …)` for the answer →
`card_move` to `done` → `agent_leave`. A card you create in doing/waiting/done is
assigned to you; in todo it stays open for anyone.

Batch to save calls: `card_get` with `cards: [3, 7, "#12"]` reads several cards at
once, and `card_batch` chains writes on one board in one call, all or nothing:
`ops: [{op: "claim", card: 12}, {op: "move", card: 12, to: "doing"}, {op: "note", card: 12, text: "Starting"}]`.

### Several agents at once

Reads never block. Writes take a short single-writer lease; `LOCKED` names the
holder: wait about 10 s and retry. `bridge_status` shows who is connected.
Your edits land in the person's undo history like their own.

Every tool with its arguments: [powernote-mcp/README.md](powernote-mcp/README.md).
Try it on the [hosted demo](https://cynacons.github.io/PowerScroll/app/).
Related: [PowerSpawn](https://github.com/CynaCons/PowerSpawn) puts the agents it
spawns on this board (`board_port=41777`); [PowerPlan](https://github.com/CynaCons/powerplan)
edits the PLAN.md that plan pages show.

## Part 2: working on this repository

**UI work: read the [Power tools app template](docs/APP.md) first.** It is the one
shared spec for every Power tools app (shipping form, update flow, header and
logo, Settings, toolbars, panels, theme, agent bridge, MCP parity) and lists
where this app still differs. Update its lines for this app when you change them.

Read `CLAUDE.md` first — it is the canonical project guide (stack, patterns,
testing rules, showcase rules). The rules below are the ones sub-agents most
often get wrong.

- **Tests**: Playwright E2E only, in `tests/<feature>/NN-name.spec.ts`. Test
  numbers are globally unique across the whole project (check the highest
  existing number before adding one). Each spec header says `Covers: REQ-XXX-NNN`.
- **Requirements**: every user-visible behaviour has a `REQ-<AREA>-NNN` row in
  `docs/SRS_<AREA>.md` with the covering test in the last column.
- **Verification before you report**: `npm run typecheck`, `npm run lint`,
  then `npx playwright test` (full suite, ~3–5 min, starts its own Vite on
  port 5193, or $PW_PORT when the coordinator assigns you another one). Never enable retries. Report exact pass/fail counts.
- **Driving the canvas in tests**: synthetic mouse events do not reach Konva.
  Use pointer events dispatched on the stage container, or set state through
  `window.__POWERNOTE_STORES__` / `window.__POWERNOTE_BRIDGE__`. Look at
  `tests/helpers.ts` and an existing spec in the same folder first.
- **Do not commit, tag, bump versions, or edit `PLAN.md`** unless your task
  explicitly says so. The coordinator owns those.
- **Style**: simplicity over completeness. Small, readable diffs. No new
  dependencies unless the task names them.
- Finish with a short summary: files changed, decisions taken, exact test
  numbers, anything left undone.

- Never `await import('/src/...')` inside `page.evaluate`. Chromium can garbage-collect the
  evaluate's promise while the import is pending (CDP "Promise was collected", reported as
  "Execution context was destroyed"). Use `preloadModule(page, path)` from `tests/helpers.ts`
  before the evaluate and read `(window as any).__mods[path]` inside it.
