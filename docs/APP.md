# Power tools app template

The Power tools apps are built to one shape. This file says what that shape is,
which app shows each part best, and where each app still differs. It is the only
copy: the other repositories link here instead of keeping their own.

**Read it before you change the UI of any Power tools app**, and before you
start a new one. When a part below says "do it like X", open X's code and copy
the behaviour, not the quirks. When your change makes an app match the template,
or makes the template better, update the "Where the apps differ" lines in the
same pull request.

Websites are a separate system: `site/family/` (copied into every repository,
see its README) styles the project sites. This file is about the apps.

## Which repositories have an app

| App | UI | Ships as | Reference for |
|---|---|---|---|
| **PowerScroll** | React + Konva, `src/components/` | one `PowerScroll.html`, data embedded | update flow, Settings, agent bridge, MCP |
| **PowerRoadmap** | React + SVG, `src/app/` | one `PowerRoadmap.html`, data embedded | header and logo, panels, theme, where a control goes |
| **PowerBoard** | React, `src/app/` | one `PowerBoard.html`, data embedded (also embedded in PowerScroll) | |
| **PowerPlan** (`powerplan`) | plain JS editor, `powerplan/web/` | served by the local powerplan process | |
| **PowerGit** | React + MUI in Tauri, `frontend/src/` | desktop installer (forked from Git Extensions) | desktop updater, theme preference |
| **PowerConsensus** | the Recorder, `powerconsensus/templates/record.html` | one HTML file written per run (read-only viewer) | |
| PowerSpawn, PowerChannel | no app UI (MCP servers + CLI) | Python packages | |

PowerScroll is the reference app overall, but no single app has every part
right yet. Each section names its own reference.

## 1. Shipping form: one HTML file that carries its data

The browser apps ship as **one self-contained HTML file** that opens offline
from disk. The document lives inside it, in a
`<script type="application/json" id="…-data">` block (`powernote-data`,
`powerboard-data`), so the file you send someone is the app and the document
together.

- One version source: `src/version.ts` (`APP_VERSION`), with `package.json`
  mirroring it.
- The single-file build is committed at `dist-template/index.html`, because the
  updater fetches it from there (section 2). Rebuild it with every version bump.
- Save writes back to the file the document was opened from (File System Access
  handle, kept in IndexedDB so it survives a reload). Ctrl+S saves. Where the
  browser has no handle, Save downloads a copy.
- A recovery copy is kept in the browser, and Settings says how much.
- The save state is always visible in the top bar.

Reference: PowerScroll `src/utils/serialization.ts`, `saveNotebook.ts`,
`fileHandleStore.ts`; release runbook `docs/RELEASING.md`.

Where the apps differ:
- PowerBoard: same format, but Open and Save are plain buttons with a dirty dot,
  no save-status label and no recovery count.
- PowerPlan and PowerConsensus are not single files you edit: PowerPlan edits a
  `PLAN.md` through its local server, the Recorder is regenerated per run.
- PowerGit is a desktop app; it has no document file.

## 2. Update flow: Settings > About & updates, rewrite in place, reload

The user updates from inside the app, and keeps their document.

1. **Check only when asked.** Pressing Check in Settings > About & updates (or
   an agent's `check_update`) asks GitHub for the latest release. Cache the answer (PowerScroll: 6 h
   in `localStorage`), skip the check under automation (`navigator.webdriver`),
   and fall back to `raw.githubusercontent.com` on a 403. An explicit check
   bypasses the cache.
2. **Fetch the new build pinned to the release tag**, from
   `raw.githubusercontent.com/<repo>/<tag>/dist-template/index.html`. Never from
   `main`, and never from the release asset: GitHub sends no CORS header on
   release downloads, so a page cannot fetch them.
3. **Inject the current document** (as it is now, unsaved edits included) and
   anything else the file carries (PowerScroll: installed extensions) into the
   new build.
4. **Rewrite the open file in place and reload.** Settle write permission
   *before* the download, while the click's user activation is still fresh.
   Download a safety backup first where the browser allows it.
5. **When the app does not know which file is open**, ask for it once with a
   file picker (suggesting the page's own name), then rewrite and reload.
   Download a backup and the updated file only when that is impossible.
6. Tell the user which of these will happen before they press Update.

The updater lives inside every saved file, so a broken route cannot repair
itself later. Settle it before the first release of a new app.

Reference: PowerScroll `src/utils/updateChecker.ts` and `docs/SRS_UPDATE.md`
for steps 1 to 4; PowerRoadmap `src/app/SettingsPanel.tsx` (v2.44.0,
SRS-PERS-042) for step 5. Decision record: PowerRoadmap `DECISIONS.md` D5, D9.

Where the apps differ:
- PowerScroll: with no file handle it downloads the updated file instead of
  asking for the file (step 5 not done yet).
- PowerBoard: no in-app update, no About section.
- PowerPlan: updated with `pip`; the editor shows no version or update state.
- PowerGit: Tauri updater (signed manifest, download, relaunch) in Settings >
  Updates; the browser demo says updates come with the desktop app. Right for a
  desktop app; keep it.
- PowerConsensus Recorder: not applicable (regenerated each run).

## 3. Header: brand, then the document's name

The top bar starts with the **app's logo and wordmark**, then a hairline
separator, then the **document's name, editable in place**. Global actions
(undo/redo, settings, export) sit at the right edge and never change with the
selection.

- The mark is the app's tile from `site/family/marks/<tool>.svg`, so the app and
  its website wear one face. The wordmark is "Power" in the text colour plus the
  tool name in the tool's hue, in Recursive, **outlined to paths** so the single
  file does not carry the font.
- On a phone the wordmark drops and the mark stays.
- The header keeps its height only while it holds things that live nowhere else
  (brand, title, undo/redo, settings). See PowerRoadmap `DECISIONS.md` D8.

Reference: PowerRoadmap `src/app/Header.tsx`, `src/app/BrandLogo.tsx`.

Where the apps differ:
- PowerScroll: no logo in the app. The left nav rail starts with a scroll icon;
  the top bar starts with the notebook name and a section/page breadcrumb.
- PowerBoard: the file title sits at the top of the board list; no logo.
- PowerPlan editor: an eyebrow line ("PowerPlan plan" + file name), no logo.
- PowerGit: its own `BrandMark` in the title strip (desktop window chrome).

## 4. Settings: one panel, a side index, About & updates last

Settings is **one overlay panel** opened from a gear in the header or rail,
closed by Escape or the backdrop. Inside:

- A side index of sections on the left, one scrolling page on the right. The
  index highlights the section you are reading and jumps on click.
- Each section has a title and one plain sentence saying what it governs and
  where the answer is kept (in the document, or in this browser).
- Section order: how the document looks, input, saving, **Agent bridge**,
  extensions if any, and **About & updates** last (version in mono, Check,
  Update, and what Update will do).
- Every setting changeable anywhere in the app is also changeable here
  (PowerRoadmap SRS-SET-010).

Reference: PowerScroll `src/components/settings/SettingsPanel.tsx` (PowerRoadmap
copies its structure).

Where the apps differ:
- PowerBoard: Settings holds the agent bridge only.
- PowerPlan editor: no settings panel.
- PowerGit: a full settings view with its own table of contents (Appearance,
  Behaviour, Identity, Tools, Updates, Recovery, Diagnostics). Same idea, its
  own layout; keep it.

## 5. Toolbars: where a control goes

Decide by the **shape** of the control, not by how important it feels:

| Control | Goes in |
|---|---|
| One press, one thing changed (a colour, delete, wrap) | the contextual toolbar that follows the selection |
| Has a text field, date, dropdown, slider or picker | a details dialog, never the toolbar |
| Structural (insert, duplicate, reorder, group) | right-click menu |
| A name | in place: double-click or F2 |
| Continuous (position, size, dates) | drag on the surface, with a precise path in the dialog |
| Global (undo, settings, export, save) | the header, fixed |

Nothing may be reachable from none of them. Every button has a `title` with its
shortcut, an `aria-label`, and a `data-testid`.

Reference: PowerRoadmap `DECISIONS.md` D7, D8, D10 and `AGENTS.md` "Where a
control goes"; PowerScroll's selection toolbars in `src/components/toolbar/`.

Where the apps differ:
- PowerScroll: tools live in a left nav rail (48 px) and a bottom toolbar that
  changes with the selection; same rule, different placement. On touch the bottom
  toolbar is drawn 36 px high with 48 px targets and stays above the keyboard.
- PowerBoard, PowerPlan: no contextual toolbar (cards and tasks edit in place).

## 6. Side panels fold, and remember it

Every side panel can **fold to a thin rail** (PowerRoadmap: 36 px) and unfold
from it, can be **resized by dragging its edge** (mouse, pen and touch; a
double-click fits it), and **remembers** its state in `localStorage` under a
versioned key (`<app>:panels:v1`). Sections inside a panel open and close
independently; none closes another. Below 768 px a panel becomes an overlay
drawer with a backdrop and closes on Escape.

Reference: PowerRoadmap `src/stores/layoutStore.ts` (`RAIL_W`),
`src/stores/panelStore.ts`; PowerScroll `src/components/sidebar/HierarchyPanel.tsx`
for the drawer.

Where the apps differ:
- PowerScroll: the hierarchy panel opens and closes (no rail) and its width is
  session-only, not remembered.
- PowerBoard: the board list is fixed.
- PowerGit: panes are cards on a darker desk with splitters (`theme/panels.ts`);
  its own system, keep it.

## 7. Theme: light and dark, one palette, one hue per tool

- Light and dark both work, and **Auto (follow the OS) is the default**. A
  user's explicit choice is remembered. The family sites use Auto, Light, Dark
  under `localStorage["power-tools-theme"]`.
- Colours come from the family palette (`site/family/power.css`): ground, paper,
  band, rule, ink, muted. The app's accent is its **tool hue**, with a lighter
  twin in dark:

  | Tool | Light | Dark |
  |---|---|---|
  | Scroll | `#2563eb` | `#77a3ff` |
  | Board | `#2e7d4f` | `#62c48f` |
  | Spawn | `#6a4bd6` | `#a993ff` |
  | Plan | `#0b7a83` | `#4fc6cf` |
  | Channel | `#966400` | `#e0b04a` |
  | Roadmap | `#be3468` | `#f17ca7` |
  | Consensus | `#62700f` | `#b8c95a` |
  | Git | `#1553c9` | `#7ec6ff` |

- Rust (`#B4552D`, dark `#e08a63`) marks a fault or something that needs the
  user, and nothing else.
- Fonts: Inter for UI. Recursive for the wordmark only (outlined).
- Check every UI change in both themes before you report it.

Reference: PowerGit `frontend/src/theme/appearance.ts` for a System/Light/Dark
preference that follows the OS live; `site/family/power.css` for the tokens.

Where the apps differ:
- PowerScroll: **light only**. The shell has no dark theme; only the board tree
  and plan pages react to the OS.
- PowerRoadmap: the theme (Dark, Light, Print) belongs to the document; a new
  document takes the OS theme once. Deliberate (a chart keeps its look when
  shared); keep it.
- PowerConsensus Recorder: Auto, Light, Dark switch, kept under its own
  `pcons-theme` key.
- PowerBoard, PowerPlan editor: follow the OS, no switch (PowerPlan takes
  `?theme=` in the URL).
- None of the apps reads the family `power-tools-theme` key yet.

## 8. Agent bridge: off by default, local only, one writer at a time

An agent works in the running app through the app's MCP server, over a
WebSocket the **page dials out** to on loopback.

- The bridge **ships in every build and is off** until the user ticks Settings >
  Agent bridge. That answer lives in this browser's `localStorage`, never in the
  document, so a file sent to someone arrives with it off.
- Settings shows the state (off, waiting, connected, displaced), how many
  commands ran and the last one, and the server address.
- Several agents share one port: the first MCP process owns the page
  connection, the others forward through it. A write takes a **lease**; a second
  writer gets `LOCKED` naming the holder. Reads are never blocked.
- The app shows **who is working**: agent presence on the document (PowerScroll:
  agent strip and lanes on the board), or at least a "connected" chip.
- An agent's edits go into the user's undo history, as one frame per batch.

| App | Port | Server |
|---|---|---|
| PowerScroll | 41777 | `powerscroll-mcp` (`powernote-mcp/`) |
| PowerBoard | 41778 | `powerboard-mcp` (`mcp/`) |
| PowerRoadmap | 5199 | `mcp/agent-bridge/server.mjs` |

Reference: PowerScroll `src/stores/useBridgeStore.ts`, `src/bridge/`,
`powernote-mcp/README.md` ("Several agents at once"); PowerRoadmap
`DECISIONS.md` D11.

Where the apps differ:
- PowerPlan, PowerGit: the MCP server talks to the files or the engine
  directly, not to a page; no bridge toggle needed.

## 9. MCP parity: whatever the user can do, an agent can do

Every change a user can make through the UI is also an MCP operation, and every
operation can sit in a batch with others (all or nothing, one undo frame). An
agent can also **see** its work (a rendered image, not markup), save to the
bound file, check for updates and run one (with `confirm: true`, after asking
the user). Where a browser rule makes something impossible for an agent (Save
As needs a real click), the tool says so instead of doing nothing.

When you add a control, add its operation in the same pull request, and extend
the parity test.

Reference: PowerRoadmap `spec/srs-web/SRS-agent-bridge.md` (SRS-ABR-025,
"Parity with the interface") and `tests/unit/agentParityOps.test.ts`;
PowerScroll `powernote-mcp/README.md` for save, `check_update` and `run_update`.

Where the apps differ:
- PowerRoadmap: no save, `check_update` or `run_update` tools yet.
- PowerScroll: no parity test.
- PowerBoard: board operations only; no save or update tools.

## Changing this file

This file describes what is true in the apps. When you bring an app in line,
delete its line under "Where the apps differ". When you find a better way, change
the part here and name its new reference. Use generic examples only: no names
from anyone's work projects.
