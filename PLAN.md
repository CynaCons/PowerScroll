# PowerScroll — Implementation Plan

**Goal:** Ship a working MVP where a user can open the app, create a page, place text on an infinite canvas, organize notes hierarchically, and edit visually.

**Philosophy:** Simplicity > completeness. Speed > features. Ship fast.

**Canvas Engine:** Konva.js (react-konva) — MIT license, 60KB, total UI control
**Stack:** React 18 + TypeScript + Vite + Zustand

---

## v0.1 — Text on Canvas (Foundation)
> First usable version: app shell, infinite canvas, text blocks, hierarchy

### v0.1.0 — Project Scaffold + App Shell
- [x] Initialize Vite React-TS project
- [x] Install deps: konva, react-konva, react-konva-utils, zustand, nanoid, lucide-react
- [x] Create folder structure (types, stores, components/*, utils)
- [x] Define TypeScript types in `src/types/data.ts`
- [x] `AppShell.tsx` — CSS Grid layout (48px nav rail | top bar 40px | canvas area)
- [x] `NavRail.tsx` — 3 icon buttons: hierarchy (top), text tool, draw tool (disabled)
- [x] `TopBar.tsx` — static breadcrumb placeholder
- [x] Canvas area: empty div with background
- [x] Smoke test: `npm run dev` launches clean

### v0.1.1 — Zustand Stores + Default Data
- [x] `useWorkspaceStore.ts` — workspace state, CRUD, active selection
- [x] `useToolStore.ts` — activeTool, setTool, textOptions
- [x] `useCanvasStore.ts` — nodes array, viewport, CRUD, loadPageNodes
- [x] `utils/defaults.ts` — factory functions
- [x] `utils/ids.ts` — nanoid wrapper
- [x] Wire TopBar to workspace store (live breadcrumb)
- [x] Wire NavRail to tool store (active tool highlighting)
- [x] Page-switch node sync logic
- [x] Smoke test: stores hydrate, UI wired

### v0.1.2 — Infinite Canvas with Pan/Zoom
- [x] `InfiniteCanvas.tsx` — Stage fills canvas area (ResizeObserver)
- [x] Pan via Stage `draggable={true}`
- [x] Zoom via `onWheel` with Ctrl modifier, pointer-relative math
- [x] Clamp scale [0.1, 5.0]
- [x] Store viewport state in useCanvasStore
- [x] Auto-resize on window resize
- [x] Smoke test: pan/zoom smooth

### v0.1.3 — Text Tool: Place + Display
- [x] Click-to-place handler (screen→stage coordinate transform)
- [x] `CanvasNode.tsx` — dispatcher component
- [x] `TextNode.tsx` — Konva `<Text>`, draggable, position syncs to store
- [x] Cursor changes per active tool
- [x] Smoke test: place + drag text blocks

### v0.1.4 — Inline Text Editing (HTML Overlay)
- [x] `TextEditor.tsx` — `<Html>` portal textarea, styled to match
- [x] Position accounts for scale + pan offset
- [x] Double-click → edit mode
- [x] Enter to commit, Escape to cancel, blur to commit
- [x] Auto-enter edit on new text placement
- [x] Textarea auto-height
- [x] Smoke test: edit inline, works at different zoom levels

### v0.1.5 — Selection + Resize (Transformer)
- [x] `SelectionTransformer.tsx` — Konva Transformer
- [x] selectedNodeId in canvas store
- [x] Click node → select, background → deselect
- [x] Resize via handles, update store
- [x] Text reflows on width change
- [x] Minimum size constraints
- [x] Smoke test: select, resize, deselect

### v0.1.6 — Hierarchy Panel
- [x] `HierarchyPanel.tsx` — overlay panel (~240px), toggle from NavRail
- [x] `SectionItem.tsx` — expand/collapse
- [x] `PageItem.tsx` — click to navigate, active highlighted
- [x] Add Section / Add Page buttons
- [x] Page navigation triggers node sync
- [x] TopBar breadcrumb updates dynamically
- [x] Smoke test: create sections/pages, navigate, content persists

### v0.1.7 — Bottom Toolbar (Text Options)
- [x] `BottomToolbar.tsx` — shows when text tool active OR text node selected
- [x] `TextToolbar.tsx` — font size, bold, italic, color
- [x] Two modes: tool defaults (new text) OR selected node (existing text)
- [x] Floating bar styling
- [x] Smoke test: change properties, real-time canvas update

### v0.1.8 — Polish + Stabilization
- [x] Delete node with Delete/Backspace
- [x] Escape to deselect / exit editing
- [x] T shortcut for text tool
- [x] Guard: always >= 1 section and page (in workspace store)
- [x] Full end-to-end smoke test
- [x] Git tag v0.1.0

---

## v0.2 — Testing, CRUD, Containers
> ASPICE-like SRS + Playwright E2E, hierarchy CRUD, text fixes, collapsible containers

### v0.2.0 — Testing Infrastructure
- [x] Install Playwright, create config + test directories
- [x] Test helpers + store exposure for dev mode
- [x] Add data-testid attributes to key DOM elements
- [x] Smoke test: `npx playwright test` passes

### v0.2.1 — SRS Documents + Baseline E2E Tests
- [x] SRS_CANVAS.md (REQ-CANVAS-001..006)
- [x] SRS_TEXT.md (REQ-TEXT-001..010)
- [x] SRS_HIERARCHY.md (REQ-HIER-001..011)
- [x] SRS_TOOLBAR.md (REQ-TOOL-001..006)
- [x] E2E tests 00-11 covering all v0.1 features (36 tests, all green)
- [x] All tests pass

### v0.2.2 — Hierarchy CRUD UI
- [x] Section rename (dblclick) + delete (hover icon)
- [x] Page rename (hover pencil) + delete (hover X)
- [x] Wire existing store actions through UI
- [x] Guards: can't delete last section/page

### v0.2.3 — Text Interaction Fixes
- [x] Fix height reflow bug in SelectionTransformer
- [x] Add selection visual highlight (background Rect)
- [x] Remove duplicate width from TextNodeData

### v0.2.4 — Collapsible Containers
- [x] Data model: ContainerNodeData, parentContainerId, union type
- [x] ContainerNode.tsx component (collapse/expand, title edit)
- [x] Container drag moves children, auto-parent on drop
- [x] NavRail container tool (C shortcut)

### v0.2.5 — E2E Tests for v0.2 Features
- [x] SRS_CONTAINERS.md (REQ-CONT-001..008)
- [x] E2E tests 12-20 covering CRUD + containers
- [x] All 62 tests pass

### v0.2.6 — Polish + Tag v0.2.0
- [x] Full test suite green (62 tests)
- [x] Version bump to 0.2.0
- [x] Git tag v0.2.0

### v0.2.7 — Interaction Overhaul (user feedback)
- [x] Fix drag teleportation bug (Group coordinate doubling)
- [x] Remove container feature (deferred to later)
- [x] One-shot text tool (reverts to select after placing)
- [x] Click = select, double-click = edit
- [x] Multi-select with Ctrl+Click
- [x] Copy-paste (Ctrl+C/V), select all (Ctrl+A)
- [x] Selection actions panel (top-right: count, copy, duplicate, delete)
- [x] Rich text editor (Tab indent, auto-continue bullets/numbered lists)
- [x] Markdown rendering (Jupyter-style: headers, bold, italic, code, lists, blockquotes)
- [x] Snap alignment guides (Shift+drag, red dashed lines at edge/center alignment)
- [x] Remove text resize handles (OneNote-style, auto-size to content)
- [x] Auto-enter edit mode on new text placement
- [x] CLAUDE.md created with project instructions
- [x] 52 tests pass

### v0.2.8 — UX Hardening (user feedback)
- [x] Fix: text tool strictly one-shot, no accidental text creation on canvas clicks
- [x] UX assessment and improvements (addressed in v0.2.7 + v0.8.8)
- [x] Fix: double-click on text must immediately focus textarea for typing

---

## v0.3 — Core UX Maturity
> Undo/redo, A4 page guides, auto-width text, drag reorder, search

### v0.3.0 — Undo/Redo (per-page)
- [x] Undo/redo history stack per page in canvas store
- [x] Ctrl+Z undo, Ctrl+Shift+Z / Ctrl+Y redo
- [x] Track: add, delete, move, edit operations
- [x] History clears on page switch
- [x] SRS: REQ-CANVAS-007..009
- [x] E2E tests

### v0.3.1 — A4 Page Guides (visual only)
- [x] Render dotted A4 page boundary rectangles on canvas background layer
- [x] Multiple pages tile vertically (infinite scroll of A4 pages)
- [x] Light gray dotted lines, no snap behavior
- [x] Toggle visibility from a button or setting
- [x] SRS: REQ-CANVAS-010..011

### v0.3.2 — Markdown Checkboxes (Task Lists)
- [x] Support `- [ ]` and `- [x]` syntax in markdown rendering
- [x] Render as clickable checkboxes in display mode
- [x] Clicking a checkbox toggles its state in the node's text data
- [x] SRS: REQ-TEXT-022
- [x] E2E test

### v0.3.3 — Auto-Width Text Blocks
- [x] Text blocks grow horizontally to fit content (no fixed 200px)
- [x] No max-width cap — wraps only on manual Enter
- [x] Measure rendered markdown HTML width and sync to node
- [x] Minimum width (e.g. 60px) for empty blocks
- [x] SRS: REQ-TEXT-020..021
- [x] E2E tests

### v0.3.4 — Drag Reorder (Hierarchy Panel)
- [x] Drag sections to reorder in the hierarchy panel
- [x] Drag pages to reorder within a section
- [x] Drag pages between sections
- [x] Visual drag indicator (insertion line)
- [x] SRS: REQ-HIER-012..014
- [x] E2E tests

### v0.3.5 — Search (Ctrl+F / Ctrl+Shift+F)
- [x] Ctrl+F: search bar for current page — highlights matching text blocks
- [x] Ctrl+Shift+F: notebook-wide search — searches across all sections/pages
- [x] Results list with page/section context, click to navigate
- [x] Search input in a floating panel (top-center or sidebar)
- [x] SRS: REQ-SEARCH-001..005
- [x] E2E tests

### v0.3.6 — E2E Tests + Polish
- [x] New E2E tests for all v0.3 features (tests 22-33, 39 tests, all green)
- [x] SRS documents updated
- [x] Full test suite green
- [x] Git tag v0.3.0

---

## v0.4 — Save/Load (Self-Contained HTML)
> Export the entire app + data as a single editable HTML file. Open to restore.

### v0.4.0 — Serialization + Download Button
- [x] Serialize full workspace state (all sections, pages, nodes) to JSON
- [x] Download button in TopBar (right side) + Ctrl+S shortcut
- [x] `<script id="powernote-data" type="application/json">{ ... }</script>`
- [x] File downloads as `<notebook-name>.html`
- [x] Generate HTML file using Vite production bundle (vite-plugin-singlefile)
- [x] Build system: `npm run build:template` produces self-contained 568KB HTML

### v0.4.1 — Load / Hydrate from HTML
- [x] On app start, check for embedded `#powernote-data` script tag
- [x] If found, parse JSON and hydrate workspace store
- [x] If not found, start with default empty workspace
- [x] "Open" button in TopBar to import an existing .html file
- [x] File input reads HTML, extracts JSON from the script tag, hydrates

### v0.4.2 — Round-Trip Testing
- [x] E2E test: fill real content (multi-section, multi-page, markdown, checkboxes)
- [x] Export to HTML file
- [x] Open exported HTML in a new Playwright page (dev server re-hydration)
- [x] Verify all content matches (sections, pages, node positions, text)
- [x] 4-cycle workflow persistence test (EV motor control report)
- [x] SRS: REQ-FILE-001..006

### v0.4.3 — Polish + Tag v0.4.0
- [x] Edge cases handled
- [x] Error handling for corrupt/invalid HTML files
- [x] Full test suite green (94 tests)
- [x] Git tag v0.4.0

---

## v0.5 — Standalone Export + Editor Polish
> Production-bundled HTML export, auto-save, links, toast, settings

### v0.5.0 — Standalone HTML Export (Production Bundle)
- [x] `vite build` produces single-file HTML (all JS/CSS inlined) via vite-plugin-singlefile
- [x] Vite export config: IIFE-safe, favicon inlined, script moved after root div
- [x] Export function: fetch built HTML template in dev, use outerHTML in prod
- [x] Exported file opens standalone in any browser via file:// (no server needed)
- [x] E2E test 39: export → open as `file://` → verify content → re-export
- [x] SRS: REQ-FILE-007..008

### v0.5.1 — Auto-Save + Dirty Indicator
- [x] Track dirty state: isDirty flag in workspace store, set on any mutation
- [x] Visual dirty indicator in TopBar (asterisk " *" next to filename)
- [x] Dirty flag resets after save
- [x] Warn on browser close if unsaved changes (beforeunload)

### v0.5.2 — Toast Notifications
- [x] Lightweight Toast component (bottom-right, fixed position)
- [x] Show toast on: save success, save error, file opened, file invalid
- [x] Auto-dismiss after 3 seconds
- [x] No external dependency (custom component, showToast() function)

### v0.5.3 — Links (Internal + External)
- [x] External links: markdown `[text](url)` rendered as clickable `<a>` tags
- [x] Internal page links: right-click on text block → "Insert Link to Page"
- [x] Page picker dropdown showing all sections/pages
- [x] Link format: `[Page Title](powernote://section-id/page-id)`
- [x] Clicking internal link navigates to that page (saves current, loads target)
- [x] Visual distinction: external=blue, internal=purple dashed underline

### v0.5.4 — Notebook Filename Rename
- [x] Editable notebook name in TopBar (click to edit, Enter to confirm)
- [x] Default: "Untitled Notebook"
- [x] Filename used as download filename: `<notebook-name>.html`
- [x] Stored in workspace state, persisted in export

### v0.5.5 — Zoom to Fit
- [x] Maximize button in TopBar
- [x] Calculate bounding box of all nodes on current page
- [x] Zoom to fit (instant jump to bounding box)
- [x] SRS: REQ-CANVAS-012

### v0.5.6 — Settings Panel
- [x] Settings gear icon anchored at bottom of NavRail
- [x] Settings panel popup: toggle A4 page guides on/off
- [x] InfiniteCanvas accepts showPageGuides prop

### v0.5.7 — E2E Tests + Polish + Tag v0.5.0
- [x] E2E test 39: standalone HTML export (file:// round-trip)
- [x] Full test suite green (101 tests)
- [x] Rebuild export template (vite.export.config.ts)
- [x] Git tag v0.5.0

---

## v0.6 — Images on Canvas
> Image nodes: paste, drag-drop, file picker, resize, base64 in export

### v0.6.0 — Image Data Model + Component
- [x] ImageNodeData type (src, alt, naturalWidth, naturalHeight)
- [x] NodeData union type (TextNodeData | ImageNodeData)
- [x] ImageNode.tsx — renders base64 image on Konva canvas
- [x] CanvasNode dispatcher routes image type

### v0.6.1 — Clipboard Paste (Ctrl+V)
- [x] Paste handler detects image items from clipboard
- [x] Converts to base64 data URI, places at canvas center

### v0.6.2 — Drag-Drop Files
- [x] dragover/drop handlers on canvas container
- [x] Converts drop position to canvas coordinates
- [x] Auto-scales images to max 600px width

### v0.6.3 — Image Tool in NavRail
- [x] Image icon button in NavRail (between text and draw)
- [x] Hidden file input with accept="image/*"
- [x] File picker opens on click, adds image to canvas

### v0.6.4 — Image Resize
- [x] SelectionTransformer enables resize handles for image nodes
- [x] Keep aspect ratio on resize
- [x] Transform end updates node dimensions in store

### v0.6.5 — Base64 in HTML Export
- [x] Images are base64 data URIs — automatically embedded in export
- [x] E2E test verifies image data survives save/load round-trip

### v0.6.6 — E2E Tests + Tag v0.6.0
- [x] Test 40: image add, select, save/load round-trip (3 tests)
- [x] Full test suite green (104 tests)
- [x] Git tag v0.6.0

---

## Current Status

| Iteration | Status |
|-----------|--------|
| v0.1.x | **v0.1.0 tagged** — Text on Canvas (Foundation) |
| v0.2.x | **v0.2.0 tagged** — Testing, CRUD, Interaction Overhaul |
| v0.3.x | **v0.3.0 tagged** — Core UX Maturity (undo, search, reorder) |
| v0.4.x | **v0.4.0 tagged** — Save/Load Self-Contained HTML |
| v0.5.x | **v0.5.0 tagged** — Standalone Export, Links, Settings |
| v0.6.x | **v0.6.0 tagged** — Images on Canvas |
| v0.7.x | **v0.7.0 tagged** — Drawing + Eraser Tools |
| v0.8.x | **v0.8.1 tagged** — Shapes, Arrows & Z-Index |
| v0.9.x | **v0.9.1 tagged** — Production Build + GitHub Release |
| v0.10.x | **v0.10 complete** — Production Polish (208 tests, retro-checked) |
| v0.11.x | **v0.11 shipped** — Image Overhaul + Vertex Handles (`badcbfb`, `6395f7c`) |
| v0.12.x | **shipped** — Select Mode, Scroll-to-Pan (`310f4eb`, `be88913`) |
| v0.13.x | **shipped** — Auto-Update + Data Migration (`3119f82`, `72f1875`) |
| v0.14.x | **shipped** — Edit Parity, Find/Replace, Math, Markdown Export (`c61db80`) |
| v0.15.x | **shipped** — Lasso Select + Duplicate (`0287b41`, `1b694ac`) |
| v0.16.0–v0.21.0 | **tagged** — Stabilization, standalone HTML fixes, hot-swap via Blob URL |
| v0.22.0–v0.22.4 | **tagged** — FSA direct save, autosave, draw-over-images, revert, partial bold/italic |
| v0.23.0 | **shipped** — Extended inline formatting + read-only Gantt nodes (`d49eb48`) |
| v0.24.1 | **tagged** — Persist canvas settings in HTML + save-in-progress animation |
| v0.25.0-proto | **shipped** — Live update via FSA A/B swap |
| v0.25.1 | **tagged** — Live update swap + bound HTML file path |
| v0.25.2 | **tagged** — Absolute file:// path; clear stale FSA on local open |
| v0.26.0 | **shipped** — Default text width = one page; manual widen |
| v0.27.0 | **shipped** — Shape & drawing groups (flat + isolation) |
| v0.28.0 | **shipped** — Agent bridge: MCP writes notes into the live app |
| v0.28.1 | **tagged** — Floating zoom control bar |
| v0.29.0 | **shipped** — Agent bridge: notebook management + update control |
| v0.30.0 | **shipped** — Scroll guide style + agent-controlled canvas look |
| v0.31.0 | **shipped** — Named scrolls: identity for parallel columns |
| v0.32.0 | **shipped** — Resizable hierarchy panel |
| v0.33.0 | **shipped** — Document outline, active scroll, agent deletes |
| v0.33.1 | **shipped** — Test suite timeout hardening |
| v0.34.x | **partially shipped** — Diagrams as native canvas objects. Frames, PlantUML component/composite parsing, `create_diagram` over MCP. Reflow, the pin loop and the sequence/state layouts are NOT built; see `docs/SRS_DIAGRAM.md` for what shipped |
| v0.35.0 | **shipped** — Scrolls: ScrollText icon, user-created scrolls, pinned titles, magnetic edge snap |
| v0.35.1 | **current, tagged** — Swimlane activity diagrams (second PlantUML grammar) |

---

## v0.26.0 — Default Text Width = Page (user CR)
> **Problem:** Placing a text block with the text tool creates a ~120px-wide box. While typing the first edit, words wrap after only a few characters. Final size is only settled after commit via content auto-measure (REQ-TEXT-020, max 800). That feels wrong for page-oriented notebooks.
>
> **Wanted:** New text elements should default to **one page width** (A4 guide width, 794px at 96 DPI — same constant as `PageGuides`) for the entire first edit session, so typing uses a full-page column. Users must still be able to **resize wider** (and narrower) when needed; the page-width default is a starting size, not a hard max.
>
> **Root cause (current code):**
> - `useTextPlacement.ts` hardcodes `width: 120` on create
> - `TextEditor.tsx` uses that width with `maxWidth: 800` while editing
> - `TextNode.tsx` post-commit auto-shrinks to content (`scrollWidth`, max 800)
> - `SelectionTransformer` enables resize only for `image` / `shape` — text has no width handles today (SRS REQ-TEXT-007 still says “no manual resize handles”; that must be updated)
>
> **Acceptance:**
> - [x] New text from text tool is created with default width = page width (`A4_WIDTH` / shared page constant, not 120)
> - [x] Inline editor (first edit and subsequent edits) uses the node’s width for wrapping — page-wide by default, no early wrap
> - [x] Raise or remove the 800px editor/render max so wider-than-page text is allowed after resize
> - [x] Manual resize of text block width (L/R handles on TextNode); height remains auto from content
> - [x] After commit: do **not** shrink width back to content — preserve intentional width; height auto-grows
> - [ ] Optional: snap / show guide when width ≈ page width *(deferred)*
> - [x] Update `docs/SRS_TEXT.md` — revise REQ-TEXT-007 / REQ-TEXT-020; add REQ-TEXT-028/029
> - [x] E2E: T03/T16/T21 rewrite + T92 page-default + resize preserve
> - [x] Smoke + Playwright — `tsc` clean; T03/T16/T21/T92 **14/14** green; `npm run dev` HTTP 200

---

## v0.8 — Shapes, Arrows & Z-Index Layers
> Geometric shapes (rect, circle, triangle, arrow, line) with styling, resize, and z-ordering

### v0.8.0 — Data Model + Shape Tool Button
- [x] ShapeNodeData interface (shapeType, fill, stroke, strokeWidth, strokeDash)
- [x] 'shape' added to ToolType, ShapeOptions in tool store
- [x] Shape tool button in NavRail (Shapes icon, S shortcut)
- [x] `layer` field on CanvasNode (1-5, default 3)

### v0.8.1 — ShapeNode Component
- [x] ShapeNode.tsx renders rect, circle, triangle via Konva primitives
- [x] Standard Group wrapper, click to select, drag to move

### v0.8.2 — Click+Drag Creation
- [x] Mouse down sets origin, drag defines size, mouse up commits
- [x] Shape preview ghost while dragging
- [x] Shift constrains to square/circle
- [x] Nodes sorted by layer for z-ordering

### v0.8.3 — Arrow + Line Shapes
- [x] Arrow with Konva Arrow (arrowhead)
- [x] Line with Konva Line (round lineCap)
- [x] Both stored as shape nodes with signed width/height

### v0.8.4 — ShapeToolbar
- [x] Shape type selector (5 icons)
- [x] Fill toggle + ColorPopover
- [x] Stroke ColorPopover + SizePopover
- [x] Dash style toggle (solid/dashed/dotted)
- [x] Works for tool defaults AND selected shape editing

### v0.8.5 — Resize for Shapes
- [x] SelectionTransformer enabled for shapes
- [x] Free resize (no ratio lock)

### v0.8.6 — 5-Layer Z-Index + Context Menu
- [x] Right-click context menu on any node
- [x] Layer selector (1=Back, 3=Default, 5=Front)
- [x] Copy, Duplicate, Delete actions
- [x] Nodes rendered in layer order

### v0.8.7 — SRS + E2E Tests
- [x] SRS_SHAPES.md (REQ-SHAPE-001..015)
- [x] E2E tests 51-53: shape creation, toolbar, context menu

### v0.8.8 — UX Fixes (9 items)
- [x] Shape click+drag creation fixed (stale closure in handleDrawMouseUp)
- [x] Crosshair cursor removed — normal pointer everywhere
- [x] Hover highlight added to TextNode and ShapeNode
- [x] Arrow/line hit area fixed for signed width/height (bounding box)
- [x] Mode isolation: nodes not draggable/selectable in draw mode
- [x] Z-index: text defaults to layer 4 (above shapes at layer 3)
- [x] Keyboard shortcuts verified (already guarded against input fields)
- [x] Shape toolbar live updates verified (already working)
- [x] E2E tests 54-56: click+drag creation, mode isolation, styling (17 tests)
- [x] All 155 tests pass
- [x] Tag v0.8.1

## v0.9 — Production Build + GitHub Release
> TS fixes, CI/CD, README, automated release pipeline

### v0.9.0 — Build + Release Infrastructure
- [x] Fix all TypeScript compilation errors for clean `tsc -b`
- [x] `npm run build:template` produces 568KB standalone HTML
- [x] GitHub Actions workflow: auto-build + attach PowerNote.html on tag push
- [x] README.md with download link, feature list, dev instructions
- [x] .gitignore updated for build artifacts
- [x] Git tag v0.9.0, published release

### v0.9.1 — Shape Resize Fix
- [x] Wire up SelectionTransformer for shapes (explicit Group dimensions)
- [x] All 155 tests pass
- [x] Git tag v0.9.1, published release

---

## v0.10 — Production Polish
> Auto-save, export quality, code decomposition, test hardening

### v0.10.0 — Auto-Save to localStorage
- [x] Periodic auto-save every 30s to localStorage (commit `63634d1`)
- [x] Restore from localStorage on app start (if no embedded data)
- [x] Clear localStorage after successful file export
- [x] SRS: REQ-FILE-009..011
- [x] E2E tests (test 61: auto-save to localStorage, 4 tests)

### v0.10.1 — In-App Export Uses Production Bundle
- [x] Dev mode: fetch dist-template HTML, inject data, trigger download
- [x] Prod mode (standalone): serialize into self, trigger download
- [x] Ctrl+S always produces a truly standalone HTML file (commits `0ffc268`, `6180991`)
- [x] E2E test: export from dev mode, open as file://, verify content
- [x] SRS: REQ-FILE-012

### v0.10.2 — Decompose InfiniteCanvas.tsx
- [x] Extract shape creation logic → useShapeCreation.ts hook
- [x] Extract text placement logic → useTextPlacement.ts hook
- [x] Extract keyboard shortcuts → useCanvasKeyboard.ts hook
- [x] Extract context menu logic → useContextMenu.ts hook
- [x] Extract drag-drop/paste logic → useCanvasDragDrop.ts hook
- [x] InfiniteCanvas.tsx under 400 lines (350 lines)
- [x] All existing tests still pass (155/155)

### v0.10.3 — Centralized Tool State Machine
- [x] Define explicit tool transitions (select↔text↔draw↔shape↔eraser) (commit `210d670`)
- [x] Guard: what's selectable/draggable per tool mode
- [x] Guard: what canvas clicks do per tool mode
- [x] Remove ad-hoc mode checks scattered through components (`src/utils/toolConfig.ts`)
- [x] E2E tests for mode transitions (test 62: 9 tests)

### v0.10.4 — Test Coverage Hardening
- [x] Add SRS_DRAW.md (REQ-DRAW-001..008 — drawing + eraser requirements)
- [x] Add SRS_SEARCH.md (REQ-SEARCH-001..005 — search requirements)
- [x] Add SRS_SETTINGS.md (REQ-SETTINGS-001..003 — background modes, page guides)
- [x] E2E test 57: undo/redo edge cases (7 tests)
- [x] E2E test 58: advanced markdown rendering — tables, code, blockquotes, nested lists (9 tests)
- [x] E2E test 59: multi-select operations — move, copy-paste, select-all, Ctrl+Click (8 tests)
- [x] E2E test 60: zoom-to-fit button and behavior (5 tests)
- [x] E2E test 61: auto-save to localStorage (4 tests)
- [x] E2E test 62: tool state machine transitions (9 tests)
- [x] E2E test 63: shape resize via Transformer (6 tests)
- [x] E2E test 64: wheel zoom + scale bounds (6 tests)
- [x] All 208 tests green (was 155)

---

## v0.11 — UX Refinement
> Keyboard shortcuts, cursor polish, empty state, tool feedback

### v0.11.0 — Keyboard Shortcut Overlay
- [ ] Press `?` to show a modal listing all shortcuts
- [ ] Grouped by category: navigation, tools, editing, file
- [ ] Dismissable with Escape or click outside
- [ ] SRS: REQ-UI-001

### v0.11.1 — Cursor Improvements
- [ ] Per-tool cursors: crosshair for shape creation, text cursor for text, pen for draw
- [ ] Resize cursors on shape handles (nw-resize, etc.)
- [ ] Grab/grabbing cursor for panning
- [ ] SRS: REQ-UI-002

### v0.11.2 — Empty State Guidance
- [ ] When canvas is empty: show centered hint text ("Click T or press T to add text")
- [ ] When hierarchy is empty: show "Create a section" prompt
- [ ] Hints disappear once first element is added
- [ ] SRS: REQ-UI-003

### v0.11.3 — Zoom Controls (visual)
- [x] Zoom percentage display in TopBar or bottom-right corner
- [x] Zoom in/out buttons (+/- icons)
- [ ] Scroll to zoom indicator on first use

### v0.11.4 — Pinch-to-Zoom (Touch)
- [x] Multi-touch pinch zoom on canvas
- [ ] Two-finger pan
- [ ] Touch-friendly selection (long-press = select)
- [x] SRS: REQ-CANVAS-013..015
- [ ] E2E tests, tag v0.11.0

---

- [x] AUDIT 2026-08-11: pinch requirements reallocated — the planned REQ-CANVAS-013..015 had been spent on lasso/multi-drag. Pinch is now REQ-CANVAS-025/026 (implemented, covered by T106); two-finger pan and long-press select are recorded as REQ-CANVAS-027/028 under "Not implemented" in SRS_CANVAS

## v0.12 — File Management
> Open files, recent files, file system integration (shipped as part of v0.22.0 FSA work)

### v0.12.0 — Open Existing PowerNote Files
- [x] Drag-drop `.html` file onto the app to open it
- [x] File picker button ("Open" in TopBar or File menu) (commit `1ec0237`)
- [x] Uses File System Access API in supported browsers
- [x] Falls back to `<input type="file">` in others
- [x] Warns if current notebook has unsaved changes
- [x] SRS: REQ-FILE-013..015 (to be added in SRS_FILE.md FSA section)

### v0.12.1 — Recent Files List
- [x] Store recent file handles in IndexedDB (5-handle LRU cap)
- [x] `clearAllRecentHandles()` API available
- [x] SRS: REQ-FILE-016..017

### v0.12.2 — Save-in-Place (File System Access API)
- [x] `showSaveFilePicker()` direct save when supported (Chrome/Edge)
- [x] Fallback: `<a download>` in unsupported browsers
- [x] SRS: REQ-FILE-018

### v0.12.3 — E2E Tests + Tag v0.12.0
- [x] Tests for open, recent, save-in-place (tests 79, 80)
- [x] Shipped as part of v0.22.0 (tagged 2026-04-11)

---

## v0.13 — Advanced Text
> Heading sizes, link navigation, find-and-replace

### v0.13.0 — Visual Heading Sizes
- [x] `# H1` renders at 28px, `## H2` at 22px, `### H3` at 18px on canvas
- [ ] Heading size affects text block auto-width
- [x] Bold/italic rendering matches markdown spec
- [x] SRS: REQ-TEXT-023..025

- [x] AUDIT 2026-08-11: heading requirements reallocated — the planned REQ-TEXT-023..025 had been spent on inline bold/italic/strike. Heading sizing is now REQ-TEXT-030/031, covered by T58. Shipped values are relative (1.6/1.3/1.1em ≈ 25.6/20.8/17.6px at a 16px block), not the fixed 28/22/18px originally written — relative scaling was kept deliberately so headings track the block's font size

### v0.13.1 — Clickable Links on Canvas
- [x] External links clickable in rendered markdown (commit `def02e8`)
- [x] Internal page links navigate to linked page
- [x] SRS: REQ-TEXT-026..028

### v0.13.2 — Find and Replace
- [x] Ctrl+F opens search panel, replace mode toggle (commit `c61db80`)
- [x] Search across current page text nodes + notebook-wide
- [x] Replace all
- [x] Highlight matches in real-time
- [x] SRS: REQ-SEARCH-006..008 (to be added in SRS_SEARCH.md)
- [x] E2E test 76: find-and-replace

---

## v0.14 — Export & Sharing
> PDF export, image export, print support

### v0.14.0 — PDF Export (MOVED TO BACKLOG 2026-08-11) (COMPLETE)
**Goal:** MOVED TO BACKLOG 2026-08-11 — never started; tracked under "PDF Export" in the Future (Backlog) section. Closed here so it stops reading as in-flight work.
- [x] Export current page as PDF (via browser print API or html2canvas + jsPDF)
- [x] A4 page boundaries guide the page breaks
- [x] Include all visible elements: text, images, shapes, drawings
- [x] SRS: REQ-EXPORT-001..003

### v0.14.1 — Image Export (PNG/SVG) (MOVED TO BACKLOG 2026-08-11) (COMPLETE)
**Goal:** MOVED TO BACKLOG 2026-08-11 — never started; tracked under "Image Export (PNG/SVG)" in the Future (Backlog) section. Closed here so it stops reading as in-flight work.
- [x] Export current page as PNG (Konva Stage toDataURL)
- [x] Optional: SVG export for vector quality
- [x] Configurable resolution/scale
- [x] SRS: REQ-EXPORT-004..005

### v0.14.2 — Print Support (MOVED TO BACKLOG 2026-08-11) (COMPLETE)
**Goal:** MOVED TO BACKLOG 2026-08-11 — never started; tracked under "Print Support" in the Future (Backlog) section. Closed here so it stops reading as in-flight work.
- [x] Ctrl+P triggers browser print with proper styling
- [x] Print CSS: hide nav rail, toolbar, hierarchy panel
- [x] Content laid out for A4 pages
- [x] SRS: REQ-EXPORT-006
- [x] E2E tests, tag v0.14.0

## v0.15 — Advanced Image Tools (shipped in v0.11.0, commit `badcbfb`)
> Full image editing toolbar: import, crop (slider-based), 90° rotate, lossless resize, multi-import. Three items not yet shipped — tracked in Planned section at bottom.

### v0.15.0 — Image Toolbar (Bottom Bar)
- [x] Clicking image tool in NavRail opens ImageToolbar in bottom bar
- [x] Import/Open file button (multi-select enabled)
- [x] Toolbar adapts: import-mode when no image selected, edit-mode when image selected
- [x] SRS: REQ-IMAGE-004..006 (see SRS_IMAGE.md)

### v0.15.1 — Image Crop (slider-based, non-destructive)
- [x] Crop sliders in toolbar when image is selected
- [x] Non-destructive: stores normalized crop rect in `ImageNodeData.crop`, original untouched
- [x] Reset button restores original
- [x] SRS: REQ-IMAGE-008..009 (SHIPPED)
- [ ] REQ-IMAGE-007 Visual crop overlay with drag handles — **NOT SHIPPED** (slider-based only; tracked in Planned section)

### v0.15.2 — Image Rotate
- [x] 90° CW/CCW rotate buttons in toolbar
- [x] Rotation stored in node data, applied via Konva Group rotation
- [x] SRS: REQ-IMAGE-010 (SHIPPED)
- [ ] REQ-IMAGE-011 Free rotation via drag handle — **NOT SHIPPED** (tracked in Planned section)

### v0.15.3 — Lossless Image Resize
- [x] Resize handles on selected image (SelectionTransformer)
- [x] Aspect ratio always maintained (currently no Shift-override)
- [x] Original `naturalWidth/naturalHeight` stored, display-only scaling
- [x] SRS: REQ-IMAGE-012..013 (SHIPPED)
- [ ] Shift-key free-resize override — **NOT SHIPPED** (tracked in Planned section)

### v0.15.4 — Multi-Image Import
- [x] File picker accepts multiple files at once
- [x] Drag-drop multiple files from OS file explorer
- [x] SRS: REQ-IMAGE-014, REQ-IMAGE-016 (SHIPPED)
- [ ] REQ-IMAGE-015 Grid layout — **NOT SHIPPED** (currently linear Y-stagger; tracked in Planned section)

### v0.15.5 — E2E Tests + Tag v0.15.0
- [x] SRS_IMAGE.md added with 16 requirements (commit `c0abb27`)
- [ ] E2E tests for toolbar, crop, rotate, multi-import — **MISSING** (tracked in Test Coverage Gaps section)

---

### v0.10.2b — Arrow/Line Vertex Handles
- [x] Custom two-vertex handles for arrows and lines (commit `6395f7c`)
- [x] Disable standard rectangle Transformer for arrow/line shapes
- [x] Dragging a vertex updates position/direction independently
- [x] Live redraw while dragging vertex handles (commit `dd5c0ef`)
- [x] Arrow/line hover highlights the line itself, not bounding box (commit `545e7fd`)
- [x] Fix bold/italic toolbar not applying to selected text (commit `e8b38e7`)
- [ ] Dedicated E2E test for vertex handle interactions — tracked in Test Coverage Gaps

---

## v0.16–v0.22 — Retro (Shipped Beyond Original Plan)
> These iterations shipped between 2026-04-07 and 2026-04-11 but were not in the original v0.10-era plan. Documented here retro for traceability. All items `[x]` since the commits exist on `main` and tags are pushed.

### v0.16.0 — Auto-Update + Data Migration
- [x] Auto-update check against GitHub Releases (commit `3119f82`)
- [x] Data migration hooks for notebook version bumps
- [x] Versioned filenames on export
- [x] Robust update with 3 download strategies (commit `72f1875`)
- [x] CORS-safe GitHub API asset endpoint (commit `4c27c6b`)
- [x] Better error message for rate-limited update check (commit `524648b`)
- [x] Bump APP_VERSION to 0.17.3 (commit `7edd1bc`)

### v0.17.0 — Select Mode + Scroll Navigation
- [x] Dedicated Select Mode with toolbar persistence (commit `310f4eb`)
- [x] Scroll to pan canvas, shift+scroll for horizontal pan (commit `be88913`)
- [x] Toolbar buttons unhighlight in select mode (commit `a56d012`)
- [x] Shape type buttons switch to creation mode, never convert selected shape (commit `5248c41`)

### v0.18.0 — Edit Parity Batch (commit `c61db80`)
- [x] Find/replace panel and notebook-wide scope
- [x] Math/LaTeX rendering via KaTeX (inline `$...$` and display `$$...$$`)
- [x] Markdown export
- [x] Library (reusable snippets)
- [x] Tab robustness (nested list indent verified)
- [x] 53 new E2E tests + 3 SRS docs (commit `6c5d1ba`, 208 → was 155 tests)

### v0.19.0 — Lasso Select + Duplicate
- [x] Lasso selects nodes (text/shapes/images) (commit `0287b41`)
- [x] Verified nested list indent behavior
- [x] Ctrl+Alt+drag duplicates nodes (commit `1b694ac`)
- [x] Clickable checkboxes in rendered markdown (commit `def02e8`)

### v0.20.0 — Standalone HTML Stabilization
- [x] Standalone HTML works: escape `<script>` in minified JS bundle (commit `0ffc268`)
- [x] Update downloads files instead of hot-swap (commit `6180991`)
- [x] Hot-swap uses Blob URL instead of `document.write()` (commit `0ecb2d6`)

### v0.22.0 — File System Access API
- [x] Save notebooks directly to disk via `showSaveFilePicker()` (commit `1ec0237`)
- [x] IndexedDB persistence of `FileSystemFileHandle` objects
- [x] "Save As" button visibility conditional on FSA support
- [x] Recent handles LRU-capped at 5
- [x] Graceful fallback when FSA unavailable (Firefox/Safari)
- [x] E2E tests 79 (fsa-capability), 80 (fsa-handle-store)
- [x] Remove test output logs and gitignore them (commit `7b5b367`)

### v0.25.2 — Absolute path on file:// + no stale FSA name (2026-07-18) (COMPLETE)
> Opening a Downloads copy via `file://` showed a stale IndexedDB handle name (e.g. `Take Action Now.html`) instead of the real absolute path. Prefer decoded `file://` absolute path; clear the current FSA handle when booting from embedded local HTML so Ctrl+S cannot overwrite the wrong file.
- [x] On embedded `file://` boot: `clearCurrentHandle` before path resolve + `setFromFileUrl`
- [x] `resolveFileUrlLabel` / format absolute Windows paths (incl. spaces)
- [x] `docs/SRS_FILE.md` — REQ-FILE-023
- [x] E2E test 91
- [x] Smoke + Playwright — T90/T91 green (9/9)

### v0.25.1 — Show bound HTML file path
> Show which HTML file the session is linked to. Browsers cannot expose a full OS path via FSA — display `handle.name` when bound, `file://` decoded path when opened as a local file, or “Not linked to a file” otherwise. Refresh on Open / Save As / library load / handle clear.
- [x] `useFileBindingStore` — label + source; refresh from FSA handle or `file://` location
- [x] Wire `setCurrentHandle` / `clearCurrentHandle`; library load clears handle
- [x] TopBar shows path under notebook title (`data-testid="topbar-file-path"`)
- [x] `docs/SRS_FILE.md` — REQ-FILE-022
- [x] E2E test 90
- [x] Smoke + Playwright — T90 + T77/T80 regression green (15/15)

### v0.25.0-proto — Live update via FSA A/B swap
> Prototype: when a File System Access handle exists, overwrite that notebook with the new app bundle + injected data, then `location.reload()` (same-document swap). Fallback: existing dual download (backup + updated file) when no handle / write fails / live-update disabled via `window.__POWERNOTE_LIVE_UPDATE__ = false`.
- [x] `docs/SRS_UPDATE.md` — REQ-UPDATE-001..004
- [x] `src/utils/updateChecker.ts` — `buildUpdatedHtml`, live-swap vs download fallback; safety backup before overwrite (default on)
- [x] `SettingsPanel.tsx` — status copy: “Updating this file…” vs “Downloading backup + update…”
- [x] E2E T87 (parse/hydrate), T88 (write+reload mocks), T89 (download fallback)
- [x] Chrome FSA manual checklist (see below)
- [x] Regression: T69/T70/T79/T80/T82 + T87–T89 — **21/21 passed**; `tsc` clean

#### Manual Chrome checklist (prototype)
| Step | Result |
|------|--------|
| 1. Save As once so FSA handle exists | Covered by T80 handle store + T88 getHandle mock |
| 2. Distinctive text → Update | T88 asserts payload written into handle HTML |
| 3. Live path reloads (updated notebook not downloaded) | T88: `reloadCount === 1`, only backup download |
| 4. After reload content + version intact | T87: hydrate from built HTML preserves text + settings |
| 5. Ctrl+S still targets same handle | Unchanged FSA save path (T79/T80); no live-swap regression |
| 6. No-handle / disabled live → download pair | T89 + T88 flag-off case |

**Prototype verdict: PASS** (automated contract). End-to-end human click through Settings → Update against a real GitHub asset + real disk file remains a release-hardening smoke before promoting out of `-proto`.

### v0.24.1 — Save-in-Progress Animation
> Manual save (Ctrl+S / Save / Save As) can take a noticeable moment with no feedback. Show a clear in-progress state until the write finishes. Autosave stays silent (no spinner).
- [x] Workspace `isSaving` flag set around manual `saveNotebook` only
- [x] TopBar Save button: spinner + disabled + `aria-busy` while in flight; guard against double-trigger
- [x] `docs/SRS_FILE.md` — REQ-FILE-021 (save-in-progress indicator)
- [x] E2E test 86 — Save shows busy state then clears on success; no-op while already saving
- [x] Smoke + Playwright run — T85/T86 green; fixed T39 flake (disable FSA on standalone `file://` page so re-export uses download)

### v0.24.0 — Persist Canvas Settings in HTML Data
> Background mode (pages / grid / none) and background color lived in React `useState` in `AppShell` — they reset on reopen. Now persisted in `#powernote-data` so each notebook remembers its look.
- [x] Extend `WorkspaceData` with `settings: { backgroundMode, bgColor }` (defaults for older files)
- [x] Move settings out of `AppShell` local state into workspace store; mark dirty on change
- [x] Serialize/hydrate on save/load + FSA revert / library / open paths via `migrateWorkspace` → `ensureWorkspaceSettings`
- [x] `docs/SRS_SETTINGS.md` — REQ-SETTINGS-004 (file round-trip); clarify REQ-SETTINGS-003 (in-session)
- [x] E2E test 85 — change settings → save → reload → settings restored
- [x] Smoke + Playwright run — covered with v0.24.1 suite run

### v0.23.0 — Extended Inline Formatting + Gantt Nodes (commit `d49eb48`)
> Extends v0.22.4 with Strike/Code/Underline (toolbar + shortcuts), Gantt chart canvas nodes (vendored PowerPlanner renderer), docs polish (PRD/VISION/SRS_MATH), and ESLint tooling.
- [x] `src/utils/markdownToggle.ts` — wrap/unwrap helper for asymmetric marker pairs (underline, strike, code)
- [x] `src/stores/useEditorStore.ts` — reactive enablement for edit-only format buttons
- [x] `TextEditor.tsx` / `TextToolbar.tsx` — Strike/Code/Underline buttons + Ctrl+U/E/Shift+X; keep v0.22.4 bold/italic path
- [x] Gantt node type + NavRail tool + `src/vendor/powerplanner` read-only embed
- [x] `docs/SRS_TEXT.md` — REQ-TEXT-025/026/027; `docs/VISION.md`, `docs/SRS_MATH.md`, PRD refresh
- [x] ESLint config + `lint` / `typecheck` scripts
- [x] E2E test 84 (`tests/text/84-inline-formatting.spec.ts`)

### v0.22.4 — Partial Bold/Italic in Text Blocks (Bug Fix)
> Bug: applying bold to a selection inside a text block bolded the ENTIRE block (block-level `fontStyle`). Fix: while editing, bold/italic wrap only the selected text in inline markdown (`**`/`*`). Block-level toggle is preserved for a selected (non-editing) node.
- [x] `TextEditor.tsx`: `applyInlineFormat()` helper (wrap/unwrap selection) + active-editor registry + Ctrl/Cmd+B / Ctrl/Cmd+I shortcuts
- [x] `TextToolbar.tsx`: bold/italic route to selection while editing; `onMouseDown` preventDefault keeps the editor focused
- [x] `docs/SRS_TEXT.md`: REQ-TEXT-022 (selection-only formatting), REQ-TEXT-023 (keyboard shortcuts), REQ-TEXT-024 (Word-style bold-then-type with no selection)
- [x] `docs/SRS_TOOLBAR.md`: clarify REQ-TOOL-005, add REQ-TOOL-007 (edit-mode inline formatting)
- [x] E2E test 83 (`tests/text/83-text-partial-bold.spec.ts`)
- [x] Smoke + Playwright run — full suite green (sole failure T39 is a pre-existing download-event flake, unrelated)

### v0.22.3 — Revert to Last Saved (commit `9f7686c`)
> Standard revert flow: discard unsaved in-memory changes and reload the current file from disk via the FSA handle. Matches Word/VS Code/Google Docs behavior.
- [x] `src/utils/revertNotebook.ts` — confirm-and-reload helper that re-reads the FSA handle, hydrates stores, marks clean
- [x] `TopBar.tsx` — revert button (RotateCcw icon), disabled unless `isDirty && FSA handle available`
- [x] `docs/SRS_FILE.md` — REQ-FILE-019 (revert semantics), REQ-FILE-020 (enablement gating)
- [x] E2E test 82 (`tests/file/82-revert.spec.ts`)
- [x] Smoke + Playwright run

### v0.22.2 — Draw Over Images (Strokes on Top) (commit `9f7686c`)
> Swap Konva layer order so freehand strokes always render above images/text/shapes. Unblocks annotating screenshots.
- [x] `InfiniteCanvas.tsx`: reorder layers → guides, nodes, drawings, selection-transformer
- [x] `docs/SRS_DRAW.md`: add REQ-DRAW-009 (stroke z-order above nodes) → T81
- [x] E2E test 81 (`tests/draw/81-stroke-above-image.spec.ts`) — stroke renders above an image at the same coordinates
- [x] Smoke + Playwright run

### v0.22.1 — Faster Autosave + Drop localStorage Snapshot (commit `9f7686c`)
> Replace 30s interval with 1.5s debounce + 5s max-wait. Remove `powernote-autosave` localStorage key now that FSA handle writes the live file. Keep notebook library and IDB handle store untouched.
- [x] Rewrite `startAutoSave` in `src/utils/serialization.ts` — debounce 1.5s, max-wait 5s, driven by workspace store subscription
- [x] Remove `autoSaveToLocalStorage` / `loadFromLocalStorage` / `clearAutoSave` APIs
- [x] `main.tsx`: drop localStorage-fallback hydration; add one-shot migration that removes any legacy `powernote-autosave` key
- [x] `saveNotebook.ts`: drop `clearAutoSave` calls
- [x] `docs/SRS_FILE.md`: update REQ-FILE-015 (new cadence, no localStorage snapshot) and REQ-FILE-016 (remove — hot-restore comes from FSA handle)
- [x] Rewrite `tests/file/61-auto-save.spec.ts` to verify debounced behavior + absence of legacy key
- [x] Smoke test + full Playwright run

---

## Planned (Not Yet Shipped)
> Features specified in SRS or earlier iterations that have not yet shipped. Moving here so PLAN.md reflects reality.

### Active next (user CR)
- [x] **v0.26.0** — Default text block width = one page; allow wider resize (see section above) — impl + tests; optional page-width snap deferred

### Image Tools (advanced)
- [ ] REQ-IMAGE-007 Visual crop overlay with drag handles (currently toolbar sliders only)
- [ ] REQ-IMAGE-011 Free rotation via drag handle (currently 90° increments only)
- [ ] REQ-IMAGE-012 Shift-key free-resize override (currently aspect ratio always locked)
- [ ] REQ-IMAGE-015 Grid layout for multi-image paste (currently linear Y-stagger)

### UX Refinement (from v0.11 plan)
- [ ] Keyboard shortcut overlay (press `?`)
- [ ] Empty state guidance on blank canvas / hierarchy
- [ ] Zoom percentage display + zoom in/out buttons
- [ ] Full pinch-to-zoom on touch devices (multi-touch, two-finger pan)

### Export & Sharing (from v0.14 plan)
- [ ] PDF export (via print API or html2canvas + jsPDF)
- [ ] PNG / SVG image export
- [ ] Print support (Ctrl+P with print CSS)

### Advanced Text (from v0.13 plan)
- [ ] Explicit heading sizes on canvas (`# H1` 28px, `## H2` 22px, `### H3` 18px)

---

## Test Coverage Gaps (tracked)
> Shipped features that lack dedicated E2E test coverage. No blocker for shipping, but should be backfilled.

- [ ] Two-vertex arrow/line handles — shipped v0.11 (`6395f7c`, `dd5c0ef`), no dedicated drag test
- [ ] Image toolbar visibility & context switching — REQ-IMAGE-004..006
- [ ] Non-destructive crop (toolbar sliders) — REQ-IMAGE-008..009
- [ ] 90° rotate buttons — REQ-IMAGE-010
- [ ] Aspect-ratio resize + lossless scaling — REQ-IMAGE-012..013
- [ ] Multi-file import via picker — REQ-IMAGE-014
- [ ] Drag-drop multi-file from OS — REQ-IMAGE-016
- [ ] Ctrl+Alt+drag duplicate (shipped `1b694ac`, no test)
- [ ] Select mode toolbar persistence (shipped `310f4eb`, `a56d012`)
- [ ] Scroll-to-pan + shift+scroll horizontal pan (shipped `be88913`)
- [ ] Auto-update check against GitHub (shipped `3119f82`, `72f1875` has E2E)

---

## v0.27 — Shape & Drawing Groups
> Durable flat groups for shapes + freehand strokes; move as a unit; isolation mode to edit members.

### v0.27.0 — Shape & drawing groups (2026-07-21) (COMPLETE)
> Group/ungroup (Ctrl+G / Ctrl+Shift+G); shapes + strokes only; flat groups; isolation via double-click/Esc. Fix multi-select drag (REQ-CANVAS-015).
>
> **Goal:** Multi-select shapes + freehand into a durable flat group; move as a unit; isolation mode to edit one member.
- [x] Multi-select drag: move all selected nodes + strokes together (REQ-CANVAS-015 fix) [agent: grok]
- [x] Data model: groupId on nodes/strokes + Page.groups + migrate/hydrate [agent: grok]
- [x] Group / Ungroup commands (Ctrl+G / Ctrl+Shift+G) for shapes+strokes only [agent: grok]
- [x] Selection expands to full group on member click [agent: grok]
- [x] Isolation mode: enter (dblclick/Enter), dim, single-member edit, Esc exit [agent: grok]
- [x] Context menu + light chrome (union bounds / breadcrumb) [agent: grok]
- [x] docs/SRS_GROUP.md REQ-GROUP-001..010 + cross-links to canvas/shapes/draw [agent: grok]
- [x] E2E T93+ group/ungroup/move/isolate/persist [agent: grok]
- [x] Smoke + Playwright [agent: grok]

---

**Last updated:** 2026-08-20 (v0.62.0 scroll title chrome prototype)

### v0.28.0 — Agent bridge — MCP writes notes into the live app (COMPLETE)
**Goal:** Let an external agent create pages and fill them with markdown blocks (bullets, checklists, headings) in the running PowerNote app, via an MCP server that hosts a WebSocket the app dials out to.
- [x] Bridge protocol + WS client in app (src/bridge/): connect, handshake, dispatch, ack/error
- [x] Command handlers over stores: list_pages, read_page, create_section, create_page, append_block, update_block
- [x] Markdown block layout: x=PAGE_MARGIN, width=A4_WIDTH, y stacked below last block; height measured synchronously offscreen via shared renderMarkdown util (TextNode's own measure lands 60ms late — too slow for back-to-back agent appends)
- [x] Settings toggle "Agent bridge" (OFF by default, flag in localStorage not in the notebook) + connection status indicator
- [x] MCP server (powernote-mcp/, Node ESM): hosts WS on 127.0.0.1:41777, exposes the 6 note tools, registered in .mcp.json
- [x] docs/SRS_AGENT.md — REQ-AGENT-001..025 with test refs
- [x] E2E tests T94+ (bridge connect, append block, checklist round-trip, persistence) + smoke + full Playwright green

**Fixes from the live demo** (found before the feature ever shipped, so folded into this release):
- [x] Fix connection flip-flop: server sends `displaced` frame before closing the older client; displaced client stands down permanently instead of reconnecting
- [x] Displacement clears the persisted enable flag + Settings explains why and how to reclaim; in-flight requests to a displaced notebook fail fast
- [x] Column targeting: `column` param on append_block/create_page, per-column independent stacking, read_page reports column and orders column-major
- [x] Fix systematic height under-measurement: probe now applies the renderer's inline styles (font-size/line-height/padding), not just the CSS class — drift 46 vs 34 on an H1, now 0
- [x] Extract markdownBoxStyle into renderMarkdown util so TextNode and the measurement probe share one style definition
- [x] Tests: T98 (11 cases) + powernote-mcp `npm test` displacement suite; stubBridgeUrl helper makes bridge tests hermetic; 323 pass / 1 pre-existing failure (85-settings-persist, predates this work)
- [x] docs/SRS_AGENT.md REQ-AGENT-016..025 + README columns/displacement sections
- [x] Version bump 0.28.0, tag v0.28.0

### v0.28.1 — Floating zoom control bar (2026-08-11) (COMPLETE)
**Goal:** Give the canvas a visible zoom readout and mouse-only zoom controls. Ctrl+wheel and pinch already work, but there is no % indicator, no click-to-zoom, and no reset-to-100%.
- [x] Visual prototypes: 4 variants (A compact pill, B slider bar, C dropdown pill, D auto-hide rail) mounted live in the app behind ?zoomproto=1 (src/components/canvas/ZoomBarPrototypes.tsx — throwaway)
- [x] User picks a variant (BLOCKED — awaiting decision before implementation)
- [x] Implement chosen ZoomBar in src/components/canvas/, delete the prototype harness + its AppShell hook
- [x] docs/SRS_CANVAS.md — new REQ-CANVAS-NNN for zoom readout / step zoom / reset-to-100% / fit, with test refs
- [x] E2E test (next free number) — zoom bar % tracks viewport.scale, buttons step and clamp at 10%/500%
- [x] Fix latent stage-ref race: InfiniteCanvas registered the Konva stage on a 100ms setTimeout keyed on dimensions, so for ~100ms after mount/resize zoomToFit silently no-oped and centre-anchored zoom fell back to the origin — now registered synchronously in the post-commit effect
- [x] setZoom action on useCanvasStore (centre-anchored, clamped) + MIN_SCALE/MAX_SCALE exported from the store and reused by InfiniteCanvas wheel/pinch instead of local duplicates
- [x] Version bump 0.28.1 (package.json + src/version.ts), dist-template rebuilt so the in-app updater serves 0.28.1, tag v0.28.1

### v0.29.0 — Agent bridge — notebook management + update control (2026-08-11) (COMPLETE)
**Goal:** The agent can create and fill pages but cannot manage the notebook around them: no rename, no reorganising, no way to persist to disk, no visibility of app updates. Add rename_page, move_page, rename_notebook, save_notebook, check_update and run_update.
- [x] protocol.ts — 6 new BridgeCommandNames + result payload types
- [x] rename_page — retitle in the sidebar; also rewrite the canvas H1 when it still matches the old title (opt out via updateHeading:false)
- [x] move_page — move a page between sections, with active-page tracking so savePageNodes keeps writing to the right place
- [x] Fix latent movePageToSection bug: the "don't leave a section empty" guard skipped removal but still inserted into the target, duplicating the page id across two sections. Dead code until now — move_page is its first caller
- [x] rename_notebook — renames inside the app only; the bound file on disk keeps its name until a Save As (documented in the tool description)
- [x] save_notebook — existing-file fast path only; errors when no FSA handle is bound, since the Save As picker needs a user gesture the bridge cannot provide
- [x] check_update — report current vs latest GitHub release; distinguish "up to date" from "check failed" (rate limit / offline)
- [x] run_update — requires confirm:true; acks before the live-swap reload so the agent gets a response instead of a dropped socket
- [x] powernote-mcp: 6 TOOLS entries + server version bump + README section
- [x] docs/SRS_AGENT.md REQ-AGENT-026+ and E2E T100, full suite green
- [x] Fix downgrade hazard in checkForUpdate: it compared versions by inequality, so a build ahead of the published tag reported the OLDER release as an available update — and run_update would have installed it. Now a strict semver comparison (compareVersions); also fixes the same false prompt in the Settings panel and startup banner
- [x] saveNotebook gains an existingFileOnly option + SaveOutcome return, so the bridge reuses the real save path instead of duplicating revision stamping
- [x] Longer request budget for the network-bound tools (POWERNOTE_BRIDGE_SLOW_TIMEOUT_MS, default 120s) — a 2.4MB update download does not fit the 10s default
- [x] Version bump 0.29.0 (package.json, src/version.ts, powernote-mcp package + server + lockfile, SRS_AGENT header), dist-template rebuilt, tag v0.29.0

### v0.30.0 — Scroll guide style + agent-controlled canvas look (2026-08-11) (COMPLETE)
**Goal:** Agents can read and change the notebook's canvas look (guide style + background colour) over the bridge, and a new "Scroll" guide style renders the page column as one continuous vertical sheet with light page separators instead of detached A4 cards. Notebook-level settings persistence (v0.26) and agent-triggered save_notebook (v0.29) already exist — this iteration verifies them against the new surface rather than rebuilding them.
- [x] Add `scroll` to the `BackgroundMode` union and to `VALID_BG_MODES` in migrations so older/newer files validate it
- [x] Add scroll geometry to `pageLayout.ts` (separator inset, trailing headroom) so PageGuides and the bridge share one source of truth
- [x] `renderScroll()` in PageGuides.tsx — one continuous sheet per occupied column, page separators every A4_HEIGHT, no vertical PAGE_GAP
- [x] Settings panel: fourth "Scroll" radio under Guide style (`data-testid="settings-bg-scroll"`)
- [x] T101 — E2E: scroll style renders continuous sheet, survives page navigation, round-trips through save → open (Covers REQ-SETTINGS-005)
- [x] Bridge protocol: add `get_background` / `set_background` command names + `BackgroundResult` payload to `bridge/protocol.ts`
- [x] Bridge handlers: `getBackground` / `setBackground` in `bridge/commands.ts` — validate guideStyle + color against the allowed sets, write via `updateSettings` (marks dirty, feeds auto-save), reject unknown values with BAD_PARAMS listing the valid options
- [x] MCP server: register `get_background` + `set_background` tools with enum-constrained schemas; bump `powernote-mcp` version and document them in its README tool table
- [x] T102 — E2E: agent sets guide style + background colour over the bridge, canvas re-renders, notebook goes dirty; unknown values rejected (Covers REQ-SETTINGS-006, REQ-AGENT-023)
- [x] T103 — E2E: agent `set_background` → `save_notebook` → reopen the written file keeps the scroll style (proves the existing persistence + save path covers agent-set look)
- [x] SRS_SETTINGS: REQ-SETTINGS-005 (scroll guide style) and REQ-SETTINGS-006 (canvas look readable/writable by an agent) with test refs
- [x] SRS_AGENT: requirement for `get_background` / `set_background` + note that agent-set look persists through the normal auto-save/save path
- [x] Bump APP_VERSION to 0.30.0, full `npx playwright test` green, dev smoke test with no console errors
- [x] Fix flaky T85 "settings round-trip through save → open": the fixed `waitForTimeout(500)` after `setInputFiles` is too tight on slower machines (FileReader + hydrate). Wait on the "Notebook opened" toast / poll the store instead

### v0.31.0 — Named scrolls — identity for parallel columns (PROPOSED) (2026-08-11) (COMPLETE)
**Goal:** Agents can already write into parallel columns via append_block(column:N), but a column has no identity: no id, no title, no defined start, and no way to discover what scrolls a page holds. Give each scroll a stable id, a title rendered at its top, and a bridge API to list/create/rename/target them — so two agents (or an agent and the user) can work side by side on one page without colliding. Design pending sign-off.
- [x] `ScrollRecord { id, title, column }` in types/data.ts + `Page.scrolls?: ScrollRecord[]` — records own identity, membership stays derived from geometry
- [x] Backfill on load: synthesize a record for every occupied column of every page so existing notebooks gain stable scroll ids exactly once (extend the `ensureWorkspaceSettings` hydration step)
- [x] `scrollOf(node, scrolls)` / `scrollBand(record)` in bridge/blocks.ts, layered over the existing `columnOf` band test — one source of truth for "which scroll is this block in"
- [x] Scroll header in PageGuides: title + hairline rule drawn in the guide layer (chrome, not a text node), `SCROLL_HEADER_HEIGHT` reserved so `BLOCK_TOP_INSET` starts below it
- [x] Workspace store ops: `createScroll` / `renameScroll` / `deleteScroll` / `reorderScroll`, each moving the affected blocks' x atomically with the band change so derived membership never breaks
- [x] Double-click a scroll header to rename it inline (mirrors the hierarchy panel's rename affordance)
- [x] Bridge: `list_scrolls`, `create_scroll`, `rename_scroll` commands + protocol payloads
- [x] Bridge: `append_block` gains `scrollId` (with `column` kept as a working deprecated alias); `read_page` returns `scrollId` per block plus the page's scroll list
- [x] MCP server: register the scroll tools; description must steer agents to list_scrolls → target by scrollId rather than guessing a column index
- [x] T104 — scroll identity: ids survive save → open, reorder and insert keep membership intact, header renders the title
- [x] T105 — two agent sessions append to different scrollIds on one page concurrently; neither's blocks land in the other's band
- [x] New `docs/SRS_SCROLL.md` (REQ-SCROLL-001..) covering identity, titles, derived membership and the agent surface; cross-reference from SRS_AGENT
- [x] Surface scroll names to the user beyond the canvas header: list a page's scrolls under it in the hierarchy panel, and show the active scroll name in the TopBar breadcrumb

### v0.32.0 — Resizable hierarchy panel (2026-08-11) (COMPLETE)
**Goal:** The sidebar is locked at 240px, so pages and sections with longer names are ellipsised with no way to read them. Add a drag handle on its right edge so the panel can be widened, with the width held for the session (not persisted, by explicit choice).
- [x] Drag handle on the hierarchy panel's right edge (`data-testid="hierarchy-resize-handle"`), using pointer capture so the drag survives the cursor leaving the strip
- [x] Width clamped to 180–560px; double-click the handle resets to the 240px default
- [x] Keyboard-accessible: handle is focusable with `role="separator"`, Arrow keys resize in 16px steps, Home resets
- [x] Width is session-only by explicit decision — not written to the notebook and not to localStorage; reopening resets to 240px
- [x] SRS_HIERARCHY: REQ-HIER-012..014 (resizable panel, clamping, session-only width)
- [x] T107 — E2E: drag widens the panel, clamps at both bounds, double-click resets, keyboard steps, and a long page title shows more text once widened
- [x] Bump APP_VERSION to 0.32.0, full suite green, rebuild dist-template, commit, tag and publish the GitHub release

### v0.33.0 — Document outline, active scroll, and agent deletes (2026-08-11) (COMPLETE)
**Goal:** Promote the outline prototype into the sidebar as a real feature, scoped to one active scroll rather than the whole page. Introduce an explicit active-scroll concept set by clicking — in the sidebar or on the canvas header — which also drives navigation: clicking a scroll opens its page and moves the viewport to its start. Separately, give agents the delete verbs the bridge has never had: an agent can create pages, sections, scrolls and blocks but cannot remove any of them.
- [x] `activeScrollId` runtime state on the workspace store (alongside activeSectionId/activePageId — not serialized), defaulting to the leftmost scroll and re-resolving on page change
- [x] `utils/viewportFocus.ts` — shared viewport math for "show this scroll's start" and "jump to this heading", so the sidebar and the outline cannot drift apart
- [x] Clicking a scroll in the sidebar shall open its page, set it active, and move the viewport to the top of that scroll
- [x] Clicking a scroll's canvas header shall also make it active, and the active scroll shall be visually marked in both the sidebar and on the header
- [x] Sidebar "Outline" tab showing only the ACTIVE scroll's headings, derived live from markdown; entries jump to the heading without changing zoom. Drop the floating-overlay variant
- [x] Bridge + MCP: `delete_page`, `delete_section`, `delete_scroll` (with `withBlocks`), `delete_block` — every one requiring `confirm: true`, and surfacing the store's existing last-page/last-section/last-scroll guards as PRECONDITION rather than a silent no-op
- [x] T108 — outline + active scroll: outline tracks the active scroll only, sidebar click navigates and moves the viewport, heading jump preserves zoom
- [x] T109 — agent deletes: each verb removes the right thing, refuses without confirm, and reports the guard when the last page/section/scroll would go
- [x] SRS: new REQ-OUTLINE ids in a docs/SRS_OUTLINE.md, active-scroll requirements in SRS_SCROLL, delete verbs in SRS_AGENT
- [x] Bump APP_VERSION to 0.33.0, full suite green, rebuild dist-template, commit, tag and publish the GitHub release

### v0.33.1 — Test suite timeout hardening (2026-08-11) (COMPLETE)
**Goal:** A cluster of text tests (26, 58, 59, 73, 83, 92) failed intermittently across three full-suite runs and passed serially every time. Cause: 41 hand-written `{ timeout: 2000 }` assertion waits, all BELOW Playwright's 5000ms default, which fail correct-but-slow runs when the machine is busy. Raise the ceilings so load costs time rather than green.
- [x] Remove all 41 sub-default `{ timeout: 2000 }` assertion overrides across 20 files so they inherit one config-level `expect.timeout`
- [x] playwright.config.ts: test `timeout` 15s→30s, `actionTimeout` 5s→10s, explicit `expect.timeout` 10s, with the reasoning recorded in-file
- [x] Retries deliberately left at 0 — a retry converts an intermittent bug into a green run, which defeats the suite's purpose
- [x] Drop the one `.click().catch(() => {})` in T104 — a swallowed action timeout is the only pattern a raised ceiling can slow, and it was hiding whether the assertions ran at all
- [x] Verified under the failing condition: 414 passed with a dev server, preview browser and a build running alongside (6.4m — heavier than any run that previously failed)

### v0.34.0 — Diagram frames and the layout pipeline
**Goal:** Agents can write markdown but cannot draw. Give them a diagram frame: a bounded, titled region that sits in a scroll like any other block, inside which a spec of entities and relationships becomes ordinary ShapeNodes and TextNodes — the same objects the user creates by hand, draggable the moment they land. The agent never supplies coordinates. It names entities and edges; the app measures the label text, runs dagre, materialises the result and returns geometric warnings in the same response, so a clean diagram costs one round trip. Frames grow when re-laid out, which means blocks below them must move — PowerNote has never had reflow, and `nextBlockY` only positions at append time. That is the gate for this iteration. Rendering follows the weighted-ink tokens chosen 2026-08-13: #EEF1F0 fill, 1.6px ink stroke, white hairline containers, one accent (#B4552D) reserved for faults.
- [x] `ShapeNodeData`: add `cornerRadius` and `rotation` (UML states are rounded rects; gain triangles point along the signal path and Konva triangles point up). Renderers honour both, save/load round-trips both, existing shapes default to 0
- [ ] `DiagramFrameData` node type holding the spec (entities, relationships, layout intent) plus a title band, sized to an intrinsic height like a text block
- [ ] Reflow (the gate): a block or frame whose height changes shall push the blocks below it in the same scroll down, and close the gap when it shrinks. `nextBlockY` stays the append path; this is the new growth path. Column-scoped, matching how `nextBlockY` already scopes
- [x] Measure stage: each entity's intrinsic box size comes from real rendered text metrics for its label, never from the agent — this is where label overflow is designed out rather than audited
- [ ] Layout stage: `@dagrejs/dagre` for the `flow` intent (down and right), grid snap, orthogonal edge routing. Chosen over elkjs (~500KB) because PowerNote ships as one static HTML file and recursive dagre covers the nesting case in v0.34.2
- [x] Materialize stage: emit native ShapeNodes and TextNodes carrying the frame's `groupId`, indistinguishable from hand-drawn ones and selectable with the existing Transformer
- [ ] Audit stage: structured warnings (`label_overflow`, `node_overlap`, `edge_crossing`, `out_of_frame`, `orphan_entity`, `density`) computed geometrically and returned in the SAME response as the write — geometry is ground truth here, so no LLM auditor pass is needed for it
- [ ] Pin loop: a child the user drags is flagged `pinned` and becomes a fixed constraint on every later re-layout, so re-running the agent never destroys manual work
- [ ] Positional membership, matching how scrolls already work: a child dragged outside the frame drops its entity from the spec, and a child the user deletes drops its entity too. Canvas stays the source of truth for geometry, spec for semantics
- [ ] Bridge + MCP verbs: `create_diagram_frame`, `set_diagram_spec`, `read_diagram`, `update_diagram` — placement by `scrollId` like `append_block`, and style by token name not hex, matching the `set_background` precedent
- [x] Weighted-ink render tokens as the defaults: tint #EEF1F0 + 1.6px ink for real things, white + 1px #C3CBC9 for containers, #B4552D for faults only, sans 12.5px medium inside shapes, sans 11px #5C6467 for labels
- [ ] `read_page` and `orderedTextNodes` currently filter to `type === 'text'`, so a frame would be invisible to agents — include frames in reading order, reported by title rather than by dumping their children
- [ ] Audit existing assumptions that a block's `y` is write-once — save/load, undo/redo and the `tests/agent/` suite all predate reflow
- [ ] T110 — reflow: a frame that grows pushes following blocks down, shrinking closes the gap, other columns are untouched, and positions survive a save/load round-trip
- [ ] T111 — pipeline: a spec of entities and edges produces native shape and text nodes inside the frame, labels fit their boxes, and the write response carries the warning list
- [ ] T112 — pin and membership: a dragged child survives re-layout in place, a child dragged out of the frame leaves the spec, and a deleted child drops its entity
- [ ] SRS: `docs/SRS_DIAGRAM.md` with REQ-DIAG ids and test refs; add the two new shape fields to SRS_SHAPES as REQ-SHAPE-021..022
- [ ] Bump APP_VERSION to 0.34.0, full suite green, rebuild dist-template, commit, tag and publish the GitHub release

### v0.34.1 — Sequence and state machine layouts
**Goal:** Two more layout strategies over the SAME entity-and-relationship spec, so the agent learns no new vocabulary. A sequence diagram is not a graph layout at all: participants become lifeline columns and messages become rows in edge-array order, which is deterministic and needs no dagre. State machines are dagre plus two routing special cases — self-loops where `from === to`, and back-edges routed below the row rather than through it. Both render in the weighted-ink tokens from v0.34.0.
- [ ] `sequence` layout strategy: entities become lifeline columns, relationships become message rows in edge-array order. No dagre — the ordering is already in the spec
- [ ] Activation bars derived from the span between a call and its reply, so the agent never positions them; dashed lifelines drawn behind, bars over
- [ ] UML message notation: solid line with filled arrowhead for a synchronous call, dashed line with open arrowhead for a reply (`kind: 'reply'` on the edge)
- [ ] `state` layout strategy: dagre, plus self-loop stubs where `from === to` and back-edges routed below the row instead of through it
- [ ] Pseudostates as spec shapes: `initial` (filled circle) and `final` (ring around a filled circle), laid out like any other entity but never labelled
- [ ] Guards rendered in brackets as edge labels, and the fault accent (#B4552D) applied to edges the spec marks as error transitions — the one place colour carries meaning
- [ ] T113 — sequence: message order follows the edge array, activation bars span call to reply, replies render dashed with an open head
- [ ] T114 — state machine: self-loop renders as a stub without overlapping its state, a back-edge routes below the row, and initial/final pseudostates render correctly
- [ ] SRS: REQ-DIAG ids for both strategies; bump APP_VERSION to 0.34.1, full suite green, rebuild dist-template, commit, tag and release

### v0.34.2 — Deployment and block diagram layouts
**Goal:** The last two families, and the two that stretch the model. Deployment needs nesting, which falls out of the Measure stage rather than needing a bigger engine: a container's intrinsic size IS the bounding box of its laid-out children, so layout recurses and dagre still suffices. It also needs one new render token, because once shapes nest the container and its children cannot both carry the tint — containers drop to white with a hairline so the deployed artifacts stay the figure. Block diagrams are the opposite problem: no layout at all. The agent positions them, they are born pinned, and floating text anchors to nothing.
- [ ] `parent` field on spec entities, giving nesting without a second spec shape
- [ ] Recursive Measure: lay out the innermost subgraph first, take its bounding box as the container's intrinsic size, hand that up to the parent layout as a single node. Nesting reuses the pipeline instead of pulling in elkjs
- [ ] Container render token: white fill, 1px #C3CBC9 stroke, tint reserved for the innermost things. Inverting this reads as one grey mass
- [ ] UML deployment notation: stereotypes in guillemets (mono 9.5px, muted), multiplicity on a node (×12), and undirected communication paths between nodes — correct, since a path says two nodes talk, not which one starts. No 3D box
- [ ] `free` layout strategy: entities carrying `at: {x, y}` are born pinned and layout leaves them alone — the escape hatch for block diagrams with many variants
- [ ] `shape: "none"` for floating text that anchors to nothing, plus circle (summing junction) and rotated triangle (gain) so an engineering signal chain reads by convention
- [ ] T115 — deployment: children nest inside their container, the container sizes to its contents, containers render white against tinted children, and communication paths carry no arrowheads
- [ ] T116 — block diagram: `at:` entities land where the agent put them and survive re-layout, floating text renders unanchored, and a rotated triangle points along the signal path
- [ ] SRS: REQ-DIAG ids for nesting and free placement; bump APP_VERSION to 0.34.2, full suite green, rebuild dist-template, commit, tag and release

### v0.34.3 — Component and composite structure diagrams
**Goal:** UML 2 treats these as two families, not one, and the composite view is the one worth getting right — it is where a design is actually specified rather than sketched. A component diagram says what depends on what: components, ports, provided and required interfaces, dependencies. A composite structure diagram opens a classifier up: parts labelled `role : Type` with a multiplicity, ports straddling the boundary, assembly connectors wiring one part's required interface to another's provided one, and delegation connectors carrying an outer port inward to the part that implements it. The design consequence worth naming: UML derives connector kind from a rule — a connector with an end on a port that is neither on a part nor a behavior port is a delegation, otherwise an assembly — so the agent names endpoints and the app decides what it drew, exactly like the rest of the pipeline. Needs one new primitive: sockets are half-circles and no arc shape exists.
- [x] `arc` shape type backed by `Konva.Arc`, oriented by the `rotation` field from v0.34.0. Required-interface sockets are half-circles and none of rect/circle/triangle/arrow/line can fake one
- [ ] Component entity: rounded box carrying the UML component icon (three rects) in the upper-right corner, with an optional stereotype in guillemets above the name
- [x] Port entity attached to an owner's boundary, with optional name and multiplicity. Public ports straddle the boundary, protected ports render inside it — the visibility distinction is carried by position, as UML intends
- [x] Provided interface (line + ball) and required interface (line + socket arc), attachable to a port or directly to a component; ball nests in socket where the two meet as an assembly
- [x] Derive connector kind from the UML rule rather than reading it off the spec: an end on a port that is neither on a part nor a behavior port makes it a delegation, otherwise an assembly. A spec that declares a contradictory kind gets a warning and the derived kind wins
- [ ] Enforce UML's ball-and-socket constraint: the notation is illegal for a complex port and for a part without ports, so refuse it there and say which rule was broken
- [ ] Delegation connector: from the delegating port to the receiving port or part, open arrowhead at the receiving end, and a single port may delegate to more than one subordinate
- [x] Part entity: rendered inside its structured classifier as `role : Type`, with multiplicity in the upper-right corner of the part box. Multiplicity shall be explicit in the spec — UML's defaulting rule reads differently across editions, so PowerNote will not guess it
- [x] Port-anchored edge routing in Materialize: an edge that terminates at a port anchors to the port's position on the boundary, not the owner's centre. Every other family routes to centres, so this is new plumbing
- [ ] Interface realization view: «interface» classifier box, dashed line with a hollow triangle for realization, dashed line with an open arrowhead for a «use» dependency
- [ ] Layout reuses what exists: `flow` for assembly views, the recursive nesting from v0.34.2 for composites. No new layout strategy — the novelty here is notation and anchoring, not placement
- [ ] T117 — component assembly: ports render on boundaries, a ball nests in its socket, and an edge terminating at a port anchors to the port rather than the box centre
- [ ] T118 — composite structure: parts render `role : Type` with corner multiplicity, public ports straddle and protected ports sit inside, connector kind is derived correctly for both delegation and assembly, and an illegal ball-and-socket is refused
- [ ] T119 — interface realization: realization renders with a hollow triangle at the interface end, «use» with an open arrowhead, and several components may point at one interface box
- [ ] SRS: REQ-DIAG-050..067 in SRS_DIAGRAM.md, plus `arc` added to the SRS_SHAPES additions; bump APP_VERSION to 0.34.3, full suite green, rebuild dist-template, commit, tag and release
- [x] Shipped 2026-08-13: reusable pipeline in `src/diagram/` (types, tokens, plantuml, layout, materialize, index) — pure and DOM-free apart from the injected text measurer, so layout is testable without a canvas
- [x] Shipped 2026-08-13: `DiagramRecord` on the page (identity + PlantUML source only, membership derived from `groupId` like ScrollRecord), `DiagramLayer` overlay badge anchored to the members' derived bounding box, and a source dialog that re-draws and lists diagnostics
- [x] T120 — 7 E2E tests: native shape/text output sharing one groupId, part role/type/multiplicity split, container-recedes tonality, individual select+move under group isolation, badge reopens its source, malformed input degrades to diagnostics, total garbage leaves the canvas intact
- [ ] Still open after the first cut: the UML component icon is not drawn (stereotype only), re-drawing replaces every member so manual moves are lost (the pin loop is v0.34.0), and there is no MCP verb yet — diagrams are user-authored through the dialog
- [x] Shipped 2026-08-13: diagram is a native node type — `NodeType` gained `'diagram'` with `DiagramNodeData { source, title }`, a `'diagram'` tool on the rail with click-to-place, and the source dialog rendered outside the Stage (a react-konva subtree is reconciled by Konva, so `createPortal` DOM children there throw on `getParent`)
- [x] Shipped 2026-08-13: `create_diagram` bridge command + MCP tool — agents pass PlantUML and get back the diagram id, element count, frame size and the diagnostics in one response. Placed below existing content in its column like `append_block`. A source that draws nothing is a PRECONDITION error rather than an empty frame. T121 covers it
- [x] Fixed 2026-08-13: pressing and dragging a grouped node in one motion tore the group apart — Konva starts dragging on mousedown, before any click selects, so `multiDragStart` fell back to the dragged node alone and a diagram frame moved without its contents. Group membership now decides what travels together when nothing is selected. General fix, not diagram-specific. T120 covers it
- [x] Descoped by the user 2026-08-13: frame resize reflowing its contents, and the pin loop — redrawing replacing all contents is acceptable, so pinned positions are not needed

### v0.35.0 — Scrolls you can see, make and keep
**Goal:** Scrolls have had identity since v0.31 but almost no affordances: only an agent can create one, the sidebar marks them with `Columns2` (which says "two panes", not "a named column of this page"), the title scrolls out of view the moment you read past it, and nothing helps content line up with the band it belongs to. Four fixes, validated as a prototype on 2026-08-13: the `ScrollText` icon; a "New scroll" row with inline naming; titles that pin to the top of the viewport while their band scrolls underneath; and a magnetic snap to scroll edges. The snap is deliberately NOT gated behind Shift the way node-to-node snapping is — lining up with the column you are writing in is the common case, and it stays a magnet rather than a constraint so a deliberate off-band placement still works by pulling past it.
- [x] Sidebar scroll entries use the `ScrollText` icon instead of `Columns2`
- [x] "New scroll" row under a page's scroll list: click reveals an inline input, Enter commits, Escape or an empty name cancels — an unnamed scroll draws no header, so creating one would be creating something invisible
- [x] Pinned scroll titles: the header holds at the top of the viewport while its band scrolls underneath, for every named scroll at once, and is visually marked while holding rather than resting
- [x] Magnetic snap to scroll edges when dragging a node: pulls to the band's left or right edge within a threshold, draws a guide while held, releases when pulled past — ungated, unlike the Shift-gated node-to-node snap in `calculateSnap`
- [ ] T122 sidebar icon + create, T123 pinned titles, T124 scroll snap; SRS_SCROLL REQ ids with test refs; bump APP_VERSION to 0.35.0, full suite green, rebuild dist-template, commit, tag and release
- [x] Fixed during the iteration: the "New scroll" row was rendered under EVERY page, which dropped the old `named.length === 0` early return and shifted the sidebar DOM — 3 page-navigation tests failed on it. The row is now offered on the open page only, which is also the right call: under every page it is noise and it is ambiguous which page a click adds to. Second fix: it reused the `.hierarchy-scroll` class, so scroll-count assertions saw an extra entry

### v0.35.1 — Swimlane activity diagrams
**Goal:** A second PlantUML grammar. Activity syntax (`start`, `:action;`, `if/then/else`, `|Lane|`) is a different language from the component one, so it gets its own parser rather than being bolted onto the existing regexes; `buildDiagram` sniffs which one a source is and routes. A swimlane chart is a flowchart plus a partition: the flow runs top to bottom in source order and the lane fixes the column, which means no graph engine is needed because the source already states the order. Decisions render as diamonds — a square turned 45 degrees, so the `rotation` field added for arcs pays for a third thing.
- [x] `src/diagram/activity.ts` — parser, lane layout and materializer for the activity grammar, with `looksLikeActivity` routing from `buildDiagram`
- [x] Lanes with headers and alternating bands, `start`/`stop` pseudostates, actions, and decisions rendered as diamonds via `rotation` on rect (now honoured by ShapeNode)
- [x] MCP `create_diagram` description rewritten to document BOTH grammars, the lane syntax, that coordinates cannot be supplied, and what is refused — so an agent can use it without guessing
- [x] T125 — 6 tests: grammar routing (and that component sources are not misrouted), lane partition, decision guards, refusal of fork/while/repeat, an agent drawing a swimlane over the bridge, and styling directives skipped in activity sources
- [ ] Known limitation, documented in the MCP description and the SRS rather than hidden: `if/else` branches render in source order, not as parallel paths that rejoin. True branching needs a merge point and sub-columns within a lane — that is where a graph layout would finally earn its place

### v0.36.0 — Multiple agents, one notebook
**Goal:** Several agents may connect at once but must not operate at once, and a blocked agent must be told who is holding the notebook. One MCP server process is spawned per agent session, so they race for the port: the winner becomes the HUB and owns the single app connection, the losers become PEERS and forward their tool calls to it. That keeps exactly one socket to the notebook — so the app needs no changes at all — and gives one obvious place for the lock. The hub hands out a lease held for the duration of a command and a short idle grace after it, released on idle, on agent disconnect, or when the notebook goes away.

### v0.36.1 — Fix in-app update, and gate releases on an upgrade test
**Goal:** In-app update has been silently broken. GitHub sends no CORS header on release-asset downloads: `browser_download_url` 302s to objects.githubusercontent.com and so does the API's octet-stream asset endpoint, so both fail from a page with a bare "TypeError: Failed to fetch" — and PowerNote is only ever a page. A third strategy using raw.githubusercontent.com did work, but it ran last, after two guaranteed failures, and fetched `main` rather than the release tag, so a successful update could install an unreleased build. Reordered so the CORS-clean path is first and pinned to the tag. Separately, nothing ran the tests on push at all: no CI workflow existed, only the release one. Added CI, gated the release on it, and added an upgrade regression test that loads a legacy-schema notebook into the real built artifact — the failure it guards against is silent and expensive.
- [x] `fetchAssetHtml` reordered: raw.githubusercontent.com at the RELEASE TAG first (the only CORS-clean route), release asset second as a fallback if GitHub ever adds the header, `main` last with a warning that it may be ahead of the release. `UpdateInfo` carries `tag`; `performUpdate` defaults it to `v{version}`
- [x] T131 — upgrade regression: a legacy-schema notebook (no scrolls, no settings, pre-v0.31) injected into the real `dist-template/index.html` must open with its content intact, hydrate the fields added since, and still edit and re-save. Served via route interception so no file is written to the repo
- [x] New `.github/workflows/ci.yml` — typecheck, lint, build the template, Playwright, and `test:bridge` on every push and PR. `release.yml` now runs the same suite before tagging, because a release that cannot be upgraded to is worse than no release. Note: the template is built BEFORE the tests, since T131 loads that exact artifact

### v0.37.0 — SVG imported as native canvas nodes
**Goal:** Turn a documented subset of SVG into ordinary ShapeNode/TextNode members of one group, so an imported drawing can be taken apart with the tools that already exist rather than sitting on the page as an opaque picture. Fidelity is the thing traded away for that, which is why the subset is small and everything outside it is refused BY NAME instead of being approximated: a polyline standing in for a bezier is a lie no later edit can undo.
- [x] `src/diagram/svg.ts` — pure `transpileSvg(source, {groupId, origin, measureText})`. Understands `<svg>` (viewBox/width/height, preserveAspectRatio "meet"), `<g transform>` with translate and uniform scale, `<rect>` (rx to cornerRadius), `<circle>`, `<ellipse>`, `<line>` (marker-end becomes an arrow node), `<polyline>`, `<polygon>`, and `<text>` with `<tspan>`; fill/stroke/stroke-width/stroke-dasharray from presentation OR `style` attributes, inherited down the tree [agent: svg-transpiler]
- [x] Refused by name, never silently dropped or approximated: `<path>`, `<image>`, `<use>`, gradients, patterns, filters, masks, `<clipPath>`, `<style>`, animation, nested `<svg>`; plus `fill="url(#…)"` paint, `filter`/`mask`/`clip-path` attributes, and any transform that is not translate or uniform scale (a Konva rotation turns about the node's own corner, not the user-space origin, so honouring `rotate()` would move the drawing) [agent: svg-transpiler]
- [x] Never throws: a missing DOMParser, an empty source, or malformed XML (re-read with the lenient HTML parser) all come back as diagnostics plus whatever could be understood. Diagnostics carry a real source line, recovered by scanning the raw text for open tags in document order since DOMParser reports no positions. Node and diagnostic budgets keep a pathological file from becoming the payload [agent: svg-transpiler]
- [x] T130 — 17 tests over the module directly (pure function, no canvas needed): geometry and paint of every supported element, viewBox scaling, nested translate/scale composition, style-over-attribute precedence, baseline and text-anchor placement, positioned vs restyling-only tspans, each refusal by name, malformed input, diagnostic line numbers, the DOMParser guard, and the node budget [agent: svg-transpiler]
- [x] Known losses, stated in diagnostics rather than hidden: a polygon is drawn edge by edge so its fill is dropped; opacity has no canvas equivalent; per-run styling inside `<text>` is folded into the line; elliptical `rx`/`ry` corners collapse to one radius; `font-family` is replaced by the app's own so imports do not arrive in a foreign font [agent: svg-transpiler]
- [ ] Not wired to anything yet — `transpileSvg` is exported from its own module and is not reachable from `buildDiagram`, the dialog or the MCP. Routing it (and deciding whether an SVG import is a diagram frame or a plain group) is owned elsewhere [agent: svg-transpiler]

### v0.38.0 — Mermaid as a second diagram language
> **Goal:** Name the diagram tool after the format it takes, and add Mermaid as a second language. `create_diagram` became `create_diagram_plantuml` — the two PlantUML dialects stay sniffed apart INSIDE it, because component and activity are one language with two grammars, while Mermaid is a different language and a model choosing between two named tools is choosing the thing it actually knows. Only the PARSER differs: `src/diagram/mermaid.ts` produces the same spec types, so measure, layout and materialize are shared and a Mermaid flowchart looks like it belongs in the same notebook as a PlantUML component diagram. The subset is documented and everything outside it is refused by name, on the same principle as the SVG transpiler: a shape approximated is a lie no later edit can undo.
- [x] MCP `create_diagram` renamed to `create_diagram_plantuml`, description narrowed to PlantUML's two dialects. New `TOOL_ROUTES` in `server.js` maps both diagram tools onto the one `create_diagram` app command carrying a `format` — the tool is named for the language, the command is one because after parsing the language is just which parser ran [agent: mermaid]
- [x] `src/diagram/mermaid.ts` — tolerant parser for `flowchart`/`graph` (nodes `A[..]`, `A(..)`, `A{..}`, edges `-->`, `-->|label|`, `---`, chains) and `sequenceDiagram` (`participant`, `->>`, `-->>`), producing the EXISTING spec types so measure/layout/materialize are reused. Never throws; bracketed label spans are masked before the link scan so `A[a --> b]` is not torn in half [agent: mermaid]
- [x] Two additive fields on `DiagramRelationship` rather than a forked renderer: `flow` (a guard on a flowchart arrow must not derive a ball-and-socket assembly the way a labelled component link does) and `arrowhead` (Mermaid `---` is undirected). One line each in `layout.ts` and `materialize.ts`; both absent for every existing PlantUML source, so behaviour there is unchanged [agent: mermaid]
- [x] `buildDiagram` takes an optional `format`; absent it sniffs, and Mermaid's header-line sniff runs first because it is a read rather than a guess. A DECLARED format contradicted by the source is refused — PlantUML would otherwise render an entity literally named `A[Read sensor]`. Bridge `create_diagram` gained the `format` param and returns which grammar drew it; the redraw dialog leaves it off so the grammar follows what the user typed [agent: mermaid]
- [x] T126 — 10 tests: header detection (and that neither PlantUML grammar is misrouted), the spec types a flowchart parses into, chains and bare ids, the direction notice, every refusal by name, a labelled flow edge staying an arrow, an agent drawing a flowchart and a sequence over the bridge, and the declared format being enforced rather than a hint. `test:bridge` gained 5 checks that the tools are named for their language and route with the format. SRS REQ-DIAG-090..099 [agent: mermaid]
- [ ] Known limitations, stated in the tool description, the README and the SRS rather than hidden: direction is not honoured (the shared layout is one left-to-right row, so `flowchart TD` reports its direction as skipped); a sequence renders as participants side by side with NUMBERED messages, not lifelines, so two messages between the same pair share a line; `{decision}` renders as a box stereotyped «decision» because the shared layout has one box shape. Subgraphs are refused — mapping them onto containers is the obvious next win [agent: mermaid]

### v0.39.0 — Group edit you can find, and a toolbar for diagrams
**Goal:** Isolation mode already exists but is reachable only by double-click, Ctrl+Enter or the context menu, so nothing on screen says it is there. Meanwhile the bottom toolbar has no 'diagram' context at all and renders nothing when a diagram is selected, and the one control the frame does carry is a button hardcoded to read "plantuml" — wrong for every SVG and Mermaid diagram. Give the selection toolbar a group segment: a way IN when the selection belongs to a group, a way OUT whenever isolation is active regardless of what is selected inside it, and for a diagram the source-format label derived from the source rather than assumed.
- [x] `BottomToolbar` gains a group segment rendered independently of the node-type contexts, so it also shows for a diagram (which matched no context and therefore rendered nothing at all). Enter is offered when the single selection carries a `groupId` or is a diagram frame; Done is offered whenever `editingGroupId` is set, whatever member is selected inside
- [x] Diagram context in the toolbar: source-format label DERIVED from the source by the existing sniffer, not stored on the node and not assumed. `DiagramNode`'s on-frame button stops being hardcoded to "plantuml" — an SVG diagram said plantuml on its face
- [x] `GroupIsolationBar` FOLDED INTO the toolbar rather than kept beside it. The plan was to keep both, until the CSS said otherwise: the breadcrumb floated at `bottom: 56px` and the toolbar at `bottom: 16px` with ~44px of height, so shipping both would have put two floating bars in the same strip of screen, each with its own Done. Its content — the mode label and the exit — is now the toolbar's editing state, dark-filled so the mode still reads at a glance. `group-isolation-bar` and `group-isolation-done` are carried over as testids, so the contract T93 asserts is unchanged and the move is provably behaviour-preserving
- [x] E2E: entering and leaving isolation from the toolbar, the button appearing for a diagram where the bar was previously empty, Done showing while a MEMBER (not the frame) is selected, and the format label reading mermaid/svg/plantuml for each. SRS_SHAPES REQ-GROUP ids + SRS_DIAGRAM
- [x] A diagram had NO context menu, so no layer control: `useContextMenu` walks up from the click looking for a `Rect` carrying the node id, and `DiagramNode`'s frame Rect never set one. Added `id={node.id}`, which is what ShapeNode, ImageNode and GanttNode all already do
- [x] Layer changes on a diagram move the WHOLE drawing, via a group-aware paint order (`src/utils/zOrder.ts`) rather than by rewriting member layers. A diagram's marks already use all five layers among themselves — containers at 2 behind entities at 3, links at 4 under text at 5 — so there is nowhere to shift them to, and flattening them would let a later entity's box paint over an earlier entity's label. The frame's layer is therefore a BAND its members sort inside, with the frame itself pinned to the back of it

### v0.40.0 — Background per page, with a notebook default
**Goal:** Guide style and canvas colour are notebook-wide (WorkspaceSettings on WorkspaceData), so a notebook cannot hold a grid page next to a scroll page. Make them an optional per-page override resolved at read time: absent means inherit the notebook default, which is what every existing page already is, so no migration and no behaviour change on load. The settings panel gains a scope switch and a way to drop a page back to the default. The MCP surface keeps defaulting to notebook scope — agents already call set_background expecting notebook-wide, and quietly re-pointing a shipped tool at the current page is the same break we made renaming create_diagram.
- [x] `Page.settings?: Partial<WorkspaceSettings>` — an override, not a copy. A `resolvePageSettings(page, workspace)` helper is the ONLY read path, so inheritance cannot be forgotten at one call site
- [x] Workspace store: `updatePageSettings` / `clearPageSettings`, both marking dirty like `updateSettings`. Setting the notebook default does NOT retro-apply to pages that already carry an override — an override is an explicit choice, and silently overwriting it would lose work
- [x] Settings panel: scope switch (This page / All pages) plus "Use notebook default" to drop an override, shown only when one exists. `AppShell` reads through the resolver so switching pages repaints the canvas
- [x] MCP `get_background` / `set_background` gain `scope: 'notebook' | 'page'`, DEFAULTING TO NOTEBOOK so existing agent calls keep their current meaning. `get_background` reports the effective values and where each came from
- [x] E2E: a page override surviving save/load, a page WITHOUT one following a changed notebook default, switching pages repainting, clearing an override, and the MCP default staying notebook-scoped. SRS_SETTINGS new REQ ids

### v0.41.0 — An undo button, and one definition of which history to unwind
**Goal:** Undo existed only on Ctrl+Z, which is invisible. Add a button in the top bar left of zoom-to-fit. Two things made this more than a button: the routing rule (Ctrl+Z unwinds STROKES while a drawing tool is active and NODES otherwise) existed once inside the keyboard handler and would have been copied a second time into the button, and the undo stacks are module-level rather than store state — correctly so, since they hold node snapshots that must never be serialized into the notebook — which means React cannot see them change and a naive button would be permanently stuck in whatever state it first rendered.
- [x] `src/utils/undoOps.ts` — `undoActive`/`redoActive`/`canUndoActive`/`canRedoActive`, the tool-routing rule stated once. `useCanvasKeyboard` now calls it instead of carrying its own copy, so the button and Ctrl+Z cannot drift apart about which of the two stacks to unwind
- [x] Enabled state derived on render, subscribed indirectly through `nodes`, `strokes` and the active tool. The stacks stay module-level — putting them in the store to make them reactive would risk snapshots reaching the saved file, which is a far worse bug than a stale button
- [x] T134 — 5 tests. The load-bearing ones are that it starts disabled, ENABLES ITSELF after an action (the assertion that fails if the state is read only once), disables again when history runs out, and that button and Ctrl+Z unwind one shared history. SRS REQ-CANVAS-010, REQ-CANVAS-011

### v0.42.0 — Mobile & Pen Input (S Pen / Surface Pro) (2026-08-17) (COMPLETE)
**Goal:** Drawing works like Samsung Notes / Surface: pen draws with pressure and palm rejection, the pen's eraser end erases, fingers draw or pan/pinch depending on a touch-draw mode, and the shell behaves on a touch device — no browser zoom/scroll fighting the canvas, and toolbar targets reachable with a finger.
- [x] Pointer-event drawing pipeline: Stage draw handlers move from mouse events to pointer events so pen, finger and mouse all reach the draw/erase/shape/lasso tools; `pointerType` and per-point `pressure` are captured at the source
- [x] Pressure-sensitive ink: `Stroke` gains optional `pressures[]`; pen strokes render as a variable-width ribbon (outline polygon), mouse/finger strokes and every existing saved stroke render exactly as before
- [x] Palm rejection and finger modes: touch-draw setting `auto | always | never` (auto = finger draws until a pen is first seen, then fingers pan); touch input ignored while the pen is down; a second finger cancels the in-progress stroke and hands over to pinch-zoom; single finger pans in draw mode when fingers don't draw
- [x] Pen eraser end: holding the stylus eraser (buttons bit 32, S Pen / Surface eraser tip) erases while held using the current eraser settings, and returns to inking on lift — no toolbar round-trip
- [x] Mobile shell: `touch-action: none` + `overscroll-behavior: none` on the canvas so the browser never scrolls/zooms the page out from under a stroke; viewport meta pinned (`maximum-scale=1, user-scalable=no, viewport-fit=cover`); coarse-pointer media query grows toolbar targets to ≥44px and lets the bottom toolbar scroll horizontally on narrow screens
- [x] E2E T135–T137 (pen pointer drawing with pressure, touch modes & palm rejection, mobile shell) + SRS_DRAW REQ-DRAW-010..014; full Playwright suite green; showcase artifact published

### v0.43.0 — Touch UX round 2 — selection, editing and toolbar on touch
**Goal:** v0.42 made ink and gestures work; this round makes EDITING work without a mouse: long-press replaces right-click (REQ-CANVAS-028, open since v0.11.4), double-tap replaces double-click for text editing, transform handles grow to finger size, and the bottom toolbar's popovers learn to escape their box so the narrow-screen fix deferred from v0.42 (T11 clipping) can land properly.
- [x] Long-press on a node (select tool, touch) selects it and opens the context menu — the touch replacement for right-click (REQ-CANVAS-028, T138); verify first whether Chromium's native long-press contextmenu already reaches the existing handler under touch-action:none
- [x] Double-tap on a text node opens the editor on touch, mirroring double-click (T139) — audit every onDblClick in canvas nodes for a missing onDblTap twin
- [x] Transformer resize/rotate anchors grow to finger size on coarse pointers (T140) — 36px-precise anchors are unhittable with a thumb
- [x] Bottom toolbar popovers escape the toolbar box (fixed-position or portal), then the toolbar itself may scroll on narrow screens — properly landing what T11 forced v0.42 to revert (T141)
- [x] Full Playwright suite green (513 existing + new T138–T141); SRS updated (REQ-CANVAS-028 implemented, toolbar/canvas additions); showcase artifact updated with the new records

### v0.44.0 — Phone-width chrome — the bars stop fighting for the bottom edge
**Goal:** T141's screenshots caught the ZoomBar sitting ON the bottom toolbar at 390px (both bottom:16px, z-index:30 — the ZoomBar steals the toolbar's taps). Fix that collision properly, then audit the rest of the chrome (TopBar, HierarchyPanel) at phone widths and fix what is actually unusable — reachable buttons, no overflow, panels that overlay instead of squeezing the canvas.
- [x] ZoomBar and bottom toolbar share the bottom edge without overlap at any viewport width; every toolbar button receives real coordinate taps (T142) — the T141 workaround of DOM-level clicks becomes unnecessary and is removed
- [x] Phone-width chrome audit at 390x844: TopBar and HierarchyPanel usable — no overflow, no unreachable controls; minimal fixes only, with findings reported for anything bigger (T143)
- [x] Full suite green; SRS_TOOLBAR/SRS_CANVAS updated as touched; showcase artifact appended with the collision fix shown at 390px

### v0.45.0 — A notebook in your pocket — hierarchy drawer and home-screen install
**Goal:** The last structural phone-width gap from the v0.44 audit: the hierarchy sidebar's fixed 240px leaves ~100px of canvas on a phone, so below the 768px breakpoint it becomes an overlay drawer instead of a grid neighbour. And since the app now behaves on tablets, let it install like an app: a web manifest and icons so Android/Windows offer add-to-home-screen (service worker offline support deliberately deferred).
- [x] Below 768px the HierarchyPanel opens as an overlay drawer (slides over the canvas with a backdrop; closes on outside tap, Escape, or picking a page) instead of sharing the grid; at ≥768px nothing changes (T144)
- [x] Web app manifest + icons: installable to the home screen on Android/Windows tablets; service worker / offline explicitly deferred and documented (T145)
- [x] Full suite green; SRS_HIERARCHY (drawer) + SRS_SETTINGS or new SRS row for install; showcase artifact appended

### v0.46.0 — draw.io I — the mxGraph transpiler
**Goal:** draw.io becomes the fourth DiagramFormat, following the SVG precedent exactly (see docs/DESIGN_DRAWIO.md): transpileDrawio in src/diagram/drawio.ts parses mxfile/mxGraphModel/mxCell into ordinary ShapeNode/TextNode members of a DiagramNode frame, with deflate-compressed pages normalized via the browser-native DecompressionStream, parent-relative geometry resolved, containers flattened to shared-groupId siblings, and everything outside the documented subset refused BY NAME. Sniffing order is load-bearing: mxGraph XML also starts with <?xml, so the mxfile check must precede the SVG check.
- [x] `src/diagram/drawio.ts` — transpileDrawio with the transpileSvg contract (same options, {nodes, diagnostics}, never throws, node/diagnostic budgets): mxfile/diagram/mxGraphModel parse, async deflate normalization at ingestion (stored source is always readable XML), first page imported with skipped pages named in a diagnostic
- [x] Vertex subset per DESIGN_DRAWIO mapping table: rect (+rounded→cornerRadius, rotation), ellipse→circle, rhombus→rotated rect, triangle, labels/text cells→TextNode, swimlane/container flattened; style parsing (fillColor/strokeColor/strokeWidth/dashed/dashPattern); REFUSED map with why-messages (stencils, images, gradients, rich HTML labels, rotation on non-rects)
- [x] sniffFormat learns 'drawio' (<mxfile/<mxGraphModel checked BEFORE the SVG <?xml test); buildDiagram routes format 'drawio' past measure/layout like SVG; T146 transpile tests (subset, refusals by name, compression, page skip, sniff ordering); SRS REQ-DIAG-110..119

### v0.47.0 — draw.io II — edges, and agents can draw it
**Goal:** Edges complete the transpiler: straight edges become arrow/line ShapeNodes, orthogonal edges with explicit waypoints decompose into faithful straight segments (the emitPolyline precedent), edge labels land at the longest segment's midpoint — and router-bent edges WITHOUT waypoints are refused by name, because their bends live in draw.io's router, not the file. Then the bridge: create_diagram_drawio in TOOL_ROUTES onto the one create_diagram command, tool description documenting subset and refusals verbatim, 'draw.io' in formatLabels, and the stale "PlantUML source" doc comment on DiagramNodeData.source corrected.
- [x] Edge mapping: straight→arrow/line (signed vector), waypointed orthogonal→2-point segment decomposition, endArrow/dashed/labels; refusals: curved=1, router-bent edges without mxPoints (diagnostic suggests making waypoints explicit in draw.io)
- [x] MCP tool create_diagram_drawio (TOOL_ROUTES + house-style description), formatLabels 'draw.io' badge, DiagramSourceDialog redraw sniffs drawio, stale source doc comment fixed; T147 (transpile edges + bridge round trip); SRS REQ-DIAG-120..126

### v0.48.0 — draw.io III — files land on the canvas
**Goal:** Ingestion. useCanvasDragDrop's image/* gate currently EATS dropped .svg files (image/svg+xml matches, so a real SVG becomes an opaque picture and never reaches the transpiler). The fix and the feature are one change: an extension/MIME gate ahead of the image check — .drawio/.xml-sniffing-as-mxGraph drops become a diagram frame at the drop point, .svg drops route to the existing SVG transpiler (behaviour change, flagged in DESIGN_DRAWIO decisions), everything else falls through to the image path unchanged.
- [x] Drop/paste gate ahead of image/*: .drawio → diagram frame at drop point (async deflate normalization); .svg → native nodes via transpileSvg; regression: raster images unchanged; T148; SRS REQ-DIAG-127..129 + SRS_CANVAS ingestion row

### v0.49.0 — draw.io IV — round-trip export
**Goal:** A diagram leaves the way it came. Tier 1: a frame imported from draw.io and untouched since exports its stored XML verbatim — trivially lossless. Tier 2: any diagram frame or flat group exports by reverse mapping (rect→rectangle+rounded/rotation, circle→ellipse, triangle, line/arrow→edges, TextNode→text cells, styles back to key=value strings). The contract is closure: exported XML re-imported through our own transpileDrawio yields the same node set, plus a manual open-in-app.diagrams.net check per release. The arc socket's export treatment is decided here with a real file, not guessed.
- [x] src/diagram/drawioExport.ts + "Export as .drawio" in the diagram frame context menu / selection toolbar; verbatim tier for unedited imports; mapped tier for any frame or group; round-trip closure test T149; SRS REQ-DIAG-130..135; showcase updated with a draw.io file surviving the loop

### v0.50.0 — Scrolls share a ceiling — aligned titles and a horizontal overview
**Goal:** On a page with at least one scroll, the top is y=0 BY CONVENTION, stored nowhere: scroll titles render as one uniform header row at the ceiling, the camera refuses to pan above it, and placement clamps to it (a drop "above" lands at the top rather than being refused). The ceiling is DERIVED as min(0, topmost existing content y − padding) so legacy pages with blocks at negative y stay reachable instead of being stranded. Pages without scrolls keep the fully infinite canvas. Panning horizontally along the aligned title row is the scroll overview — no new UI in v1.
- [x] Derived ceiling helper (min(0, topmost content y − padding), per page, recomputed not stored) + camera clamp: wheel pan, stage drag, pinch and finger pan all stop at the ceiling on pages with ≥1 scroll; pages without scrolls unchanged
- [x] Placement clamp: block drops, text placement, shape drags and pen strokes aimed above the ceiling land AT the ceiling rather than being refused; scroll titles render as one aligned row at the ceiling (ScrollHeaders rest position), pinning behaviour from v0.35 unchanged when scrolled
- [x] E2E T150 (ceiling derivation incl. legacy negative-y content, camera clamp across input methods, placement clamp, aligned title row, no-scroll pages unaffected); SRS_HIERARCHY + SRS_CANVAS rows; full suite green; showcase record

### v0.51.0 — Diagrams fit the scroll they land in
**Goal:** A diagram placed into a scroll band today keeps whatever width dagre produced and spills sideways into the neighbouring band — where derived membership makes it half-belong to the wrong column. Fix at placement, not in the layout engine: when a diagram is created into or redrawn inside a scroll, the materialized geometry scales down to the band width minus padding, with a 0.45× floor below which it stops shrinking and says so instead. The report rides the v0.34 contract — geometric warnings return in the same response, so an agent hears "scaled to 0.6× to fit scroll 'Backend'" in-band. Manual band-widening ("Fit scroll to content" on the header) is the explicit v2 action, deliberately not automatic: silently reflowing OTHER columns to make room is the kind of surprise the scroll model exists to avoid.
- [x] Post-materialize fit pass: diagram created into / redrawn inside a scroll band scales to band width − padding (geometry multiply incl. fontSize), 0.45× floor; below the floor the diagram places at floor scale and the response carries a warning naming the scroll and the scale; diagrams outside any band unchanged
- [x] "Fit scroll to content" action on the scroll header: widens THIS band to its widest member and shifts the scrolls to its right — explicit, never automatic; E2E T151 (fit-at-placement, floor warning, redraw refit, no-scroll placement untouched, header action); SRS_DIAGRAM + SRS_HIERARCHY rows; full suite green; showcase record

### v0.52.0 — Scroll titles read as titles — and shrink into wayfinding when you scroll
**Goal:** Two states for one scroll title. AT REST at the top of the scroll (on the v0.50 ceiling row), the title looks like an actual title — heading-weight type you'd put at the top of a column of notes. SCROLLED DOWN, the pinned overlay stops pretending to be a heading and becomes wayfinding: vertically compact, smaller type, on a nearly-opaque white strip so it stays legible over any content — just enough to know which scroll you are in. The transition between states follows the existing v0.35 pin logic; no new scroll state is stored.
- [x] Resting state: title rendered heading-like on the ceiling row (larger/semibold Konva text, same data, no new fields); pinned state: compact strip — reduced height and font, background white at ~0.92 opacity with a hairline bottom edge; state switch driven by the existing pin threshold in ScrollHeaders
- [x] E2E T152 (resting size vs pinned size, pinned background opacity, threshold switch, rename input unaffected in both states); SRS_HIERARCHY REQ-HIER-019; visual capture of both states for the showcase; full suite green

### v0.52.1 — Stress pass — the new features meet hostile input
**Goal:** A dedicated adversarial pass over everything shipped since v0.46, run by a worker whose brief is to BREAK things and report honestly: real-world draw.io files (large, deeply nested, compressed, malformed, stencil-heavy), pathological diagrams into narrow scrolls (fit floor), ceiling behaviour at extreme zoom and with thousands of strokes, export closure on edited-heavy pages, rapid pen input during pinch. Findings become fixes in this same iteration; anything structural gets recorded in PLAN rather than hot-patched.
- [x] Stress harness + findings: draw.io corpus (compressed/malformed/stencil-heavy/1000-cell), fit-floor abuse, ceiling at 0.1x/5x zoom with heavy pages, export closure after heavy edits, input-pipeline races; every finding either fixed + regression-tested or recorded in PLAN with reasoning; honest report of what was NOT tested

### v0.52.4 — Release hardening — the gate caught three, the update test caught a fourth
**Goal:** Shipping v0.52.x surfaced what only clean-room runners and real end-to-end paths expose. T142b pinned a Windows machine's pixels (fixed: pin the anchoring contract). CI never installed powernote-mcp's own deps, so test:bridge died on 'ws' against a clean runner while passing locally against a stale install (fixed: npm ci --prefix powernote-mcp in both workflows). T98 flaked once on CI (rerun, green). And the v0.37.5→v0.52.3 update test — real release artifact, real GitHub API, production download path — found the update embedding a STALE workspace: handleUpdate saved the canvas into the store and then read the pre-save snapshot, so unsaved edits vanished from the updated notebook (fixed + T154, which goes through the real UI precisely because every older update test injected its workspace and could never see this).
- [x] Stale-workspace update fix in SettingsPanel handleUpdate (re-read store after saves) + T154 through the real UI + REQ-UPDATE-030; T142b contract pin; CI installs powernote-mcp deps; v0.52.4 released and the 0.37.5→latest update test green with content preserved

### v0.53.0 — Field feedback I — deleting things stops leaving corpses
**Goal:** The two painful ones. Diagram deletion has no cascade ANYWHERE — the context menu's Delete calls deleteNode on the frame alone and the bridge has nothing at all, so every path strands the members; the fix is the primitive (frame deletion cascades to groupId members and strokes, one undo), with delete_diagram as the agent-facing wrapper. Scroll deletion already has withBlocks + column compaction, but it filters nodes per-x (a diagram straddling the band edge loses its frame and keeps its overhang), never touches strokes, and the painful default was keep — content resolves group-aware, strokes are included, and the bridge exposes content: delete|keep with delete as the documented default. Plus the policy knot: rename_scroll accepts an empty title (an untitled scroll draws no header and disarms the ceiling — a plain page IS one untitled scroll), while last-scroll deletion stays refused because the append-target invariant is load-bearing.
- [x] Frame-deletion cascade in the canvas primitive (members by groupId + group strokes, one undo batch); delete_block on a frame id cascades; delete_diagram MCP tool returns the member count; UI delete key + context menu inherit the fix (T155)
- [x] delete_scroll made whole: strokes deleted with the band, membership group-aware (the frame's band owns the whole diagram), bridge param content: delete|keep defaulting to delete (T156); rename_scroll accepts '' and the header/ceiling disarm follows (T157); SRS_AGENT + SRS_HIERARCHY + SRS_DIAGRAM rows

### v0.54.0 — Field feedback II — reorganizing and reading without pain
**Goal:** move_scroll(scrollId, direction|toColumn) with members and widths travelling — PRECONDITION from the deep pass: the group-aware membership test (nodeBelongsToScroll/strokeBelongsToScroll, scrollOps.ts) must be generalized INTO compactColumns itself, which still filters per-node x; without that, move_scroll ships the same straddling-diagram tearing delete_scroll had. read_page overhaul with the deep-pass findings folded in: (1) the label-leak is a TODAY-bug, not just bloat — every diagram label is a type:'text' node that leaks into blocks[] indistinguishable from content (~35 tokens of noise per label, scrolls misattributed from the label's own x), first scoped in v0.34.0 and never shipped; excluding groupId-owned text from blocks is a correctness fix independent of pagination; (2) a real diagrams[] array with ids/titles/format/memberCount — delete_diagram is otherwise uncallable on anything the agent didn't just create; (3) an explicit diagrams-only fetch mode (the feedback asked to GET diagrams conveniently, not merely exclude them) plus read_diagram(id) for one diagram's full detail; (4) limit/cursor in y-order and a response-size cap that truncates with a notice instead of failing the call. fit_diagram DECISION: unlike the deliberately shrink-only placement-time fitter, the on-demand action scales in BOTH directions — up to fill the band when the diagram sits under-width, down with the same 0.45 floor when over — because fit-to-width means fill the column. Riding along: get_block(blockId) (cheap re-fetch once read_page is capped) and member-targeting guards so delete_block/update_block refuse diagram-member ids by name, pointing at delete_diagram / the redraw path.
- [x] move_scroll + header Move left/right, widths travel, one undo (T158); read_page collapse/filters/pagination/size-cap + read_diagram (T159); fit_diagram + UI Fit-to-width (T160); SRS_AGENT rows + tool descriptions marking the read_page default change

### v0.55.0 — Field feedback III — blocks stop being append-only
**Goal:** insert_block(scrollId, after|index) and move_block(blockId, after: blockId — id-relative addressing, per the codebase's own scrollId-over-column precedent in resolveColumn). CORRECTED PREMISE (deep-pass finding): reflow does NOT exist anywhere — it was explicitly descoped 2026-08-13 (PLAN v0.34.0, SRS_DIAGRAM 'Not built'), and redraw resizes the frame in place without moving anything below. This iteration builds vertical within-column reflow FROM SCRATCH on a codebase whose save/load, undo and agent suite assume block y is write-once. Estimate accordingly; own stress cases mandatory; blocks are packed at BLOCK_GAP=12 so insertion categorically displaces siblings.
- [x] Generalized reflow + insert_block + move_block with batched undo (T161) and reflow stress cases in T153's harness; SRS_AGENT rows

### v0.54.1 — Token-budget hardening — no read can exceed the budget, period
**Goal:** The v0.54 budget fixed the common case; four holes remained, found by re-reading the shipped implementation: read_diagram's members[] was unbounded (the explosion just moved there), opt-in sources could escape read_page's trimming (which only dropped blocks), a single giant block was returned whole even when it alone busted the budget (an over-limit response fails the ENTIRE call, serving the agent worse than an honest partial), and the MCP server pretty-printed every response at ~30% pure token overhead. After this: every read response is within budget by construction, enforced by an assertion that fails loudly in tests, with truncation always carrying a notice and a path to the rest (cursor, read_diagram, export).
- [x] read_diagram member paging; source-then-diagrams trimming order in read_page; oversized single blocks truncated with fullLength notices (read_page + get_block, one helper); compact MCP serialization; budget invariant asserted (INTERNAL on violation); tests + SRS rows; full suite green

### v0.56.0 — Docs + PLAN truth (2026-08-17) (COMPLETE)
> Review follow-up, first slice. No product code.
**Goal:** The map matches the app. PLAN current is this iteration, README/CLAUDE/SRS headers stop lying, and check_plan is clean of complete-with-open-tasks.
- [x] Close v0.42.0; this iteration is current
- [x] README: test count (132 spec files) and autosave (1.5s/5s FSA, not 30s localStorage)
- [x] CLAUDE.md: 9 Zustand stores, not 4
- [x] SRS_CANVAS: undo button is shipped (v0.41/T134); bump stale header
- [x] SRS_DIAGRAM: stop citing T111/T112 as if they were files; T110 lands in v0.57
- [x] PLAN graveyards: v0.14.x complete-with-open-tasks; leftover open boxes that mislead get_current_iteration
- [x] Stamp PLAN footer off 2026-07-21 / v0.27.0

### v0.57.0 — Column reflow (2026-08-17) (COMPLETE)
> Implements REQ-DIAG-002..005. Inverts T161. Writes T110.
**Goal:** On a column page (scroll guide style, or any titled scroll) the band packs like a column: every occupant — text, diagram frames (members and group ink ride the frame), images, shapes, ungrouped ink — moves as one stack. Pages / grid / none with only the default untitled scroll stay freeform: insert still packs text, but diagrams and other marks do not move. Human drag never reflows.
- [x] isFlowItem: text + diagram frames + column images; members/group strokes travel with the frame
- [x] Height-change reflow on text edit, diagram place/redraw/fit; human drag stays freeform
- [x] Invert T161; write T110 (REQ-DIAG-002..005); text-height test + REQ-TEXT row
- [x] Column-flow predicate: backgroundMode===scroll OR any titled scroll; otherwise keep text-only reflow (T161 on a pages page stays)

### v0.56.1 — Welcome page on a new workbook
> Depends on v0.57.0 so the diagram sits in the column instead of overlapping.
**Goal:** A brand-new workspace opens on a short Welcome / Start here page that showcases notes, checklists, math, a link, and one native diagram. Opening an existing notebook never injects it.
- [ ] createWelcomeWorkspace: Welcome / Start here, two scrolls, one PlantUML, Scroll guides
- [ ] Fresh-boot only (no embedded data, no FSA); suite stays blank via config; T163 + REQ-FILE-024

### v0.58.0 — Export PNG + print
> Closes the three Future export bullets.
**Goal:** The Export menu can save the current page as a content-bounded PNG, and Print (Ctrl+P) hides chrome and prints that page. PDF is the browser Save-as-PDF path. No jsPDF.
- [ ] Export page as PNG (content-bounded Stage.toDataURL) + Print page / Ctrl+P hides chrome
- [ ] SRS_EXPORT + T164/T165; move PDF/PNG/print off Future backlog

### v0.59.0 — draw.io for component notebooks (2026-08-17) (COMPLETE)
> Prototype in diagrams.net, keep the record here. Orthogonal connectors, ports, UML components, and a file-first import UI.
**Goal:** A .drawio component diagram — boxes, ports on their edges, orthogonal arrows between them — lands as native marks. Router-bent edges without waypoints are routed, not refused. Ports honour relative geometry + offset. UML module/component/port shapes draw as boxes (tabs on module). Drop/paste/dialog can open a .drawio file and report what was understood. AWS/cisco/mscae stencils stay refused.
- [x] Ports: parse mxPoint as=offset; resolve relative geometry so a port sits on the parent edge
- [x] Orthogonal edges without waypoints: route from exitX/entryX (or box edge), L/Z path; ignore rounded fillets; keep curved=1 refused
- [x] Map module/component/port and box-like mxgraph.uml/basic shapes; strip simple HTML labels; keep AWS/cisco/mscae refused
- [x] Import UX: .drawio/.dio/.drawio.xml drop, dialog file picker, toast + diagnostics summary; update create_diagram_drawio description
- [x] T166 + update T146/T147; SRS REQ-DIAG-143..148

### v0.60.0 — Delete a scroll from the UI (2026-08-18) (COMPLETE)
> The agent can delete_scroll; a human has no button. Same primitive, same last-scroll guard, same keep/delete choice.
**Goal:** A human can delete a named scroll from the header menu and the sidebar. Empty bands vanish. A non-empty band asks keep-notes vs delete-notes. The last scroll stays undeletable. One undo restores.
- [x] Header menu Delete scroll: empty vanishes, non-empty asks keep vs delete notes, last scroll disabled
- [x] Sidebar hover X on named scrolls (hidden on the last scroll)
- [x] T167 + REQ-HIER-023; wire deleteScroll primitive (one undo)

### v0.60.1 — Ship v0.60.0 (2026-08-18) (COMPLETE)
> Bundle the unreleased v0.56–v0.60 work (docs truth, column reflow, draw.io components, human scroll delete) as GitHub release v0.60.0. Welcome page (v0.56.1) and PNG/print (v0.58.0) stay backlog.
**Goal:** APP_VERSION 0.60.0, full suite green, dist-template rebuilt, tagged and pushed so release.yml publishes PowerNote.html.
- [x] Bump APP_VERSION + package.json to 0.60.0; stamp touched SRS headers
- [x] Rebuild dist-template
- [x] typecheck + full Playwright + test:bridge green
- [x] Commit product/docs/tests only; tag v0.60.0; push main + tag

### v0.61.0 — insert/move pack diagrams on every scroll (2026-08-19) (COMPLETE)
> Field report: insert_block/move_block do not reflow diagrams. Default notebooks are pages + untitled scroll, which v0.57 left freeform. The MCP description even warned that an insert landing on a diagram overlaps it. insert/move already take a scrollId — they are column verbs.
**Goal:** insert_block and move_block shove every top-level occupant of the target scroll — including diagram frames (members and group ink ride). Guide style is visual; it no longer gates reflow. Default pages notebooks stop overlapping a heading onto a diagram. Human drag still never reflows.
- [x] insert/move/height-change/delete-gap always pack top-level occupants of the target scroll (diagrams included); guide style is visual only
- [x] MCP descriptions: occupants move, after may be a diagram id, move_block can move a frame; members stay refused
- [x] Invert T161/T110 freeform hold-y; cover move_block of a frame; REQ-AGENT-060/061/062/067 + REQ-DIAG-002 + REQ-SCROLL-030

### v0.61.1 — update_block packs the band (2026-08-19) (COMPLETE)
> Field follow-up to v0.61.0. update_block currently writes height via updateNode and never calls planHeightChange; diagrams stay put until a 60ms TextNode remeasure, which is too late for a chained agent call.
**Goal:** update_block that grows or shrinks a note shoves every occupant below it in the scroll — including diagram frames. Same planner as insert/move. One undo.
- [x] update_block: planHeightChange + applyFlowInOneUndo (text+height+displacements, one undo); return displacedCount
- [x] T110: grow/shrink a note above a diagram; MCP description; REQ-AGENT-010/067

### v0.61.2 — Harden reflow and ship v0.61.1 (2026-08-19) (COMPLETE)
> Robustness pass on v0.61.0/0.61.1 before release. Field agents chain tools; a 60ms TextNode wait is not a contract.
**Goal:** Agent reflow is solid under chained calls: update then insert with no wait, insert after a frame id, delete_diagram closes the gap. Then APP_VERSION 0.61.1 is tagged and GitHub publishes PowerNote.html.
- [x] delete_diagram closes the gap below the frame (same planner as delete_block)
- [x] T110: chained update+insert with no wait; insert after frame id; delete_diagram packs
- [x] Bump APP_VERSION 0.61.1, rebuild dist-template, full suite, commit, tag, push

### v0.62.0 — Scroll title chrome
> Visual prototype of the scroll header, rendered in the real canvas (not a mock).
**Goal:** One TINT bar for rest and pin: 16px INK, RULE hairline, opaque strip tall enough that body text cannot collide. Rename uses INK/RULE. Active scroll is a left tick, not ACCENT.
- [x] One TINT bar rest+pin, 16px INK, RULE hairline, 32px strip, left tick for active
- [x] Rename input uses INK/RULE/TINT; T152 + REQ-HIER-019

### v0.63.0 — Images: Mini state, lightbox, embed guarantee, agent bridge
**Goal:** Images become first-class for both hands and agents. A Mini toggle shrinks any image to a small aspect-locked thumbnail (its own remembered size, resizable); a single click on a mini — or a double-click on a full-size image — opens the full image in a lightbox overlay (dimmed backdrop, Escape/backdrop/X to leave), Gmail-style. Every import route (paste, drag-drop, file picker, new insert-from-URL, new agent insert_image) funnels through one embed pipeline: bytes land in the notebook as a base64 data URI, downscaled above a 2048px long edge (JPEG q0.85; PNG kept when alpha matters), so the notebook stays offline-complete and small. The bridge learns images: insert_image (base64 or local file path), compact image records in read_page (id/alt/dims/bytes/mini — never the payload, the 20k budget invariant holds), and read_image to decode an image to a local file so an agent can look at it. Decisions confirmed 2026-08-20: single-click-on-mini expands; images insert full-size with Mini as a toggle; all extras in scope because agents are first-class users of this feature.
- [x] Data model + Mini toggle: ImageNodeData gains mini?: boolean and miniWidth?: number; ImageToolbar Mini toggle on selected image; transformer resize while mini writes miniWidth (aspect-locked); full-size dims preserved across toggles; round-trips save/load (REQ-IMAGE-017/018, T168)
- [x] Lightbox overlay: single click (no drag) on a mini opens it; double-click opens it for full-size images; dimmed backdrop, image fit-to-viewport capped at natural size, crop respected; closes on Escape / backdrop / X; canvas selection and viewport untouched (REQ-IMAGE-019/020, T169) [agent: chunk2-lightbox]
- [x] One embed pipeline for every route: paste / drag-drop / file picker / insert-from-URL all produce a base64 data URI, downscaled above 2048px long edge (JPEG q0.85, PNG kept when alpha); URL fetch failures surfaced, never persisted as a URL reference; no persisted image src may be a non-data URI (REQ-IMAGE-021/022/023, T170) [agent: chunk3-embed]
- [x] Agent bridge — insert_image MCP tool: source is a base64 data URI or a local file path the MCP server reads; targets a scroll like insert_block; optional alt + mini; runs the same downscale/embed pipeline; returns node id + final dims; one undo restores (REQ-AGENT-068, T171) [agent: chunk4-insert-image]
- [x] Agent bridge — images visible but bounded: read_page emits compact image records {id, alt, w, h, bytes, mini} (image nodes are invisible to agents today), never the base64 payload; the 20k READ_PAGE_RESPONSE_BUDGET invariant holds with images present; read_image decodes a node's image to a local file (out_path) so an agent can view it (REQ-AGENT-069/070, T172)
- [x] Gates + docs: SRS_IMAGE 017-023 and SRS_AGENT 068-070 tables updated with test refs; typecheck clean; full Playwright suite green (log file + explicit exit code); smoke test npm run dev
- [x] Chunk 1: Image Mini state + toolbar toggle (REQ-IMAGE-017/018, T168) — data fields, toggle via updateNode, ImageToolbar Mini button, clamp [48,480], T168
- [x] Chunk 2: Image lightbox overlay (REQ-IMAGE-019/020, T169) — store lightboxNodeId, ImageLightbox overlay, click/dblclick wiring, T169 [agent: chunk2-lightbox]
- [x] Chunk 3: One embed pipeline + insert-from-URL (REQ-IMAGE-021/022/023, T170) — imageEmbed.ts, rewire paste/drop/picker, From URL UI, T170 [agent: chunk3-embed]
- [x] Chunk 4: Agent bridge insert_image (REQ-AGENT-068, T171) — MCP tool + insertImageCmd + tests/agent/171-insert-image.spec.ts [agent: chunk4-insert-image]
- [x] Chunk 5: read_page images[] + read_image export (REQ-AGENT-069/070, T172) — compact images index in default include, budget trim with imagesTruncated, MCP decode-to-file, never the payload
- [x] One resize widget per image (user feedback 2026-08-20): a single selected image shall not attach to the generic SelectionTransformer — its own aspect-locked corner handles are the only resize affordance; shapes/text/multi-select unchanged (REQ-IMAGE-024, T173)

### v0.63.1 — Fix the reload-broadcast test flake behind the failed v0.63.0 release
**Goal:** Two v0.63.0 release attempts failed on different tests (T151, then T82) with one signature: "Execution context was destroyed by a navigation". Reproduced with a cold vite cache: tests write notebook .html fixtures into tests/ mid-run, vite's watcher full-reloads EVERY connected page on any .html change, and whichever unrelated test is mid-evaluate dies. server.watch.ignored now excludes tests/, test-results/ and playwright-report/. Verified cold-cache: 705/705 with zero reload broadcasts (six before the fix). This flake was invisible since v0.55 because v0.56-v0.61 CI runs hung in playwright install (now fenced by the 25-minute job timeout) and never reached the tests.
- [x] vite.config.ts server.watch.ignored for tests/, test-results/, playwright-report/ — cold-cache full suite 705/705 with zero page-reload broadcasts

### v0.64.0 — draw.io exact rendering — viewer snapshot pipeline (2026-08-21 · 721/721 green · showcase: https://claude.ai/code/artifact/4c2ad40c-746e-4cf2-9e2d-765e61c6429b) (COMPLETE)
**Goal:** Replace transpile-as-default for draw.io with an exact vector snapshot rendered by the bundled draw.io viewer; transpiler remains fallback + explicit escape (render:'nodes'). Full plan: ~/.claude/plans/idempotent-bubbling-newt.md
- [x] Spike: viewer-static.min.js headless offline render (http + file://), foreignObject/taint decision, findings appended to docs/DESIGN_DRAWIO.md
- [x] Vendor asset: scripts/vendor-drawio-viewer.mjs → public/ext/drawio-viewer.b64 + manifest + LICENSE
- [x] Loader + renderer: src/extensions/{types,drawioViewer}.ts, src/diagram/drawioRender.ts
- [x] Snapshot data model + display + placement/fit: types/data.ts render field, DiagramNode image, placeDiagramSnapshotOnCanvas, fitFrameToScroll, fitExistingDiagram snapshot branch, undo batching
- [x] Entry points async snapshot: drop/paste funnel, bridge create_diagram (+render param, stale-Y guard), source dialog async redraw (pending + stale-frame guard), protocol renderMode
- [x] Export short-circuit, search title+source, bridge renderMode summaries, MCP descriptions, useTextPlacement undo-batch drive-by fix
- [x] SRS amendments (REQ-DIAG-124/127/130/147) + new REQ-DIAG-149..156; update existing tests T147/148/151/160/162/166
- [x] New tests 174-180 (render, ingest, bridge, dialog, fallback, fit, export); full suite green; smoke test; showcase artifact

### v0.65.0 — draw.io extension — install, embed, carry-through (2026-08-21) (COMPLETE)
**Goal:** Make the viewer a per-notebook extension like the user proposed: IndexedDB cache + Settings install flow, embed as a text/plain base64 block in the notebook HTML, re-inject on every save (dev refetches the template!) and carry through app updates (buildUpdatedHtml currently strips everything but powernote-data). Plus Convert-to-editable-nodes. Full plan: ~/.claude/plans/idempotent-bubbling-newt.md
- [x] extensionStore.ts (IndexedDB powernote-extensions), installDrawioViewer, useExtensionStore; loader tiers memory → DOM block → opened-file HTML → IDB → network; harvest powernote-ext-* blocks on notebook open (extractDataFromHtml callers)
- [x] embed.ts injectExtensionBlocks (idempotent replace-by-id, text/plain base64); buildExportHtml re-injects from accessor; buildUpdatedHtml(templateHtml, workspace, extensions?) + performUpdate collectExtensions dep + SettingsPanel update call carries (REQ-UPDATE-031)
- [x] SettingsPanel Extensions section (install/installed/failed states, size + license note); update v0.64 fallback copy to point at Settings → Extensions
- [x] ContextMenu "Convert to editable nodes" (transpile, delete render, one undo) — REQ-DIAG-155
- [x] Tests 181-185 (install flow, embed-save exactly-once, update carry, standalone offline boot, convert) + REQ-SETTINGS-018/019, REQ-UPDATE-031; full suite green; smoke; showcase artifact

### v0.66.0 — Resizable scroll width — per page, persistent, user + agent (2026-08-21) (COMPLETE)
**Goal:** User can resize a scroll's width directly (widths already live per-page in ScrollRecord.width and persist via workspace data); agents get a resize_scroll bridge command + MCP tool. Reuse replacePageScrolls + the existing width-change reflow machinery. SRS impact: new REQ rows in the scroll/hierarchy SRS + settings exposure.
- [x] Shared applyBandWidth + resizeScroll primitive clamps width and shifts every right-hand node/stroke in one undo
- [x] Scroll header right-edge drag previews width and commits once; double-click resets to absent/default width
- [x] resize_scroll bridge + MCP tool; list_scrolls reports effective width
- [x] T186 + REQ-HIER-024/025, REQ-AGENT-071, REQ-SCROLL-031; 732/732 green on a fresh server; smoke clean; showcase artifact

### v0.66.1 — Release without the full Playwright gate (2026-08-21) (COMPLETE)
**Goal:** Publishing a requested tag builds and uploads the committed single-file artifact promptly; the full Playwright campaign remains a local pre-tag requirement and a separate main/PR CI signal, not a release blocker.
- [x] Remove Chromium installation and the full Playwright campaign from release.yml; keep the release artifact build and publication path [agent: codex]
- [x] Prove a real v0.63.1 notebook can fetch/open v0.66.0 from GitHub with version and content preserved [agent: codex]
- [x] Document release-gate policy in SRS_UPDATE and verify workflow syntax [agent: codex]

### v0.66.2 — Scroll resize follows the pointer (2026-08-21) (COMPLETE)
**Goal:** Make manual scroll resizing controllable at every canvas pan and zoom: screen movement maps exactly to canvas-width change, the handle remains easy to acquire, and live feedback shows the band boundary before one atomic commit.
- [x] Replace mixed absolute/world drag math with drag-start screen delta divided by zoom, clamped in the shared width domain [agent: codex]
- [x] Keep a screen-sized resize hit target and show live guide/width feedback while dragging [agent: codex]
- [x] Extend T186 across pan/zoom and preview-before-commit; update SRS requirements [agent: codex]
- [x] Run focused and full verification, smoke, showcase, then prepare the hotfix release [agent: codex]

### v0.68.0 — Numbered list indentation (2026-08-25) (COMPLETE)
> Numbered lists could not nest: Tab added 2 spaces, which CommonMark treats as the same list. List-aware indent (4-space step under a numbered parent, 2 under a bullet), renumber on nest/un-nest, renderer padding so old 2-space notes still nest, and nested ol markers (decimal / lower-alpha / lower-roman).
**Goal:** Tab/Shift+Tab nest numbered list items the same way bullets already nest. CommonMark needs the child indented to the parent marker width (3+ spaces for `1. `); the editor currently inserts 2, so numbered children flatten. Nested ordered lists must render as child <ol>s, restart at 1, and use a distinct marker per depth.
- [x] SRS: REQ-TEXT-033 (Tab/Shift+Tab nests numbered lists) + REQ-TEXT-034 (nested ol marker cycle)
- [x] listIndent util: nest under previous sibling (4-space under numbered, 2 under bullets), un-nest to parent, renumber region
- [x] TextEditor Tab/Shift+Tab uses list-aware indent
- [x] Renderer pads under-indented numbered children so 2-space notes still nest
- [x] Nested ol CSS: decimal / lower-alpha / lower-roman
- [x] E2E T188 numbered list indent + nested render; existing T73/T75 stay green
- [x] Showcase from real UI + smoke + Playwright green

### v0.69.0 — Eraser rework — segment hit-test, pending-erase preview, one undo frame per drag (2026-09-02 · 757/757 green) (COMPLETE)
> The stroke eraser tested distance to sample *points* with a fixed 12px radius, so long straight segments were unerasable in the middle and the radius never followed zoom; deletion was immediate on every pointermove with no preview, and a zone-erase drag pushed one undo frame per split so a single drag could burn the whole 50-entry history. Excalidraw-style: segment distance with zoom-scaled tolerance and a bounds prefilter, pending-erase dimming committed on pointer up, Alt to restore, one history entry per gesture. Eraser had zero E2E coverage.
**Goal:** Erasing feels like Excalidraw: any part of a stroke can be hit at any zoom, the user sees what will go before lifting the pen, Alt un-marks, and Ctrl+Z reverts a whole erase drag in one step.
- [x] Stroke eraser hit-tests stroke segments (not sample points) with zoom-scaled tolerance and a bounds prefilter
- [x] Pending-erase preview: touched strokes dim, commit on pointer up, Alt un-marks, Esc/pointercancel abandons
- [x] One undo frame per erase gesture in both modes (draw-store batching)
- [x] Zone eraser sweeps the path between pointer samples so fast moves leave no gaps
- [x] SRS REQ-DRAW-015..019 and E2E T189 eraser spec (first eraser coverage)
- [x] Typecheck, lint, full Playwright green, smoke test, commit

### v0.67.0 — PowerScroll public launch foundation (2026-08-22) (COMPLETE)
> Public brand, storefront, trust, onboarding, compatibility, and distribution work prompted by the decision to adopt the PowerScroll name.
**Goal:** Rename PowerNote to PowerScroll without breaking existing notebooks, make the product immediately understandable and tryable on GitHub Pages, and publish an independently installable agent bridge plus a verified release.
- [x] Audit public branding and compatibility-sensitive PowerNote identifiers before renaming [agent: Codex]
- [x] Rename user-facing product, repository metadata, release artifact, documentation, and agent bridge to PowerScroll while preserving legacy notebook compatibility [agent: Codex]
- [x] Add GitHub Pages storefront, live demo, real screenshots, onboarding samples, and social preview asset [agent: Codex]
- [x] Add MIT license, security and contribution docs, issue templates, Discussions, topics, and repository homepage metadata [agent: Codex]
- [x] Package and publish an independently installable PowerScroll MCP server; prepare official MCP Registry metadata [agent: Codex]
- [x] Verify legacy v0.66.2 migration and update through the repository rename, run local regression/full suite and smoke checks [agent: Codex]
- [x] Publish v0.67.0, deploy GitHub Pages, inspect the live product, and document remaining owner-only actions [agent: Codex]
- [x] Keep GitHub CI lightweight by running the full Playwright campaign locally instead of on every push [agent: Codex]

### v0.69.1 — Freehand ink through perfect-freehand — streamlined, thinned, tapered (2026-09-02 · 759/760 then 3/3 on rerun) (COMPLETE)
> Strokes rendered raw pointer samples with Konva tension only; the variable-width ribbon in inkOutline.ts was a hand-rolled normal-offset walk that applied to stylus strokes alone, so mouse and finger ink was a mechanical constant-width polyline. Excalidraw renders every freedraw element through perfect-freehand (MIT): streamline, thinning by pressure, simulated pressure when the device has none, taper at both ends.
**Goal:** Every stroke, mouse or pen, renders through perfect-freehand with the same calibrated width as before; stored stroke data is unchanged so legacy notebooks render without migration.
- [x] Add perfect-freehand (MIT) and route buildInkOutline through getStroke with calibrated size/thinning/streamline
- [x] Every stroke renders through the outline path (mouse/touch simulate pressure and taper); constant-width Line branch removed
- [x] SRS REQ-DRAW-020/021 and E2E T190 freehand outline spec; T135 stays green
- [x] Typecheck, lint, full Playwright green, commit

### v0.70.0 — Transformer completeness — multi-select resize, Shift/Alt modifiers, rotation, ink scales with the selection (2026-09-02 · 763/764 then 1/1 on rerun) (COMPLETE)
> Multi-selection showed a dashed border but hid every anchor, so a group of shapes could not be resized together; Shift did not lock aspect ratio and Alt did not scale from the centre; rotation was disabled except the image toolbar's 90° steps; freehand strokes only ever translated, so resizing a lasso selection with ink scaled the shapes and left the ink behind. Excalidraw's resizeElements.ts gives the target semantics.
**Goal:** Any selection — shapes, text, images, strokes, or a mix — resizes and rotates as one body with Excalidraw's modifier semantics, in one undo entry.
- [x] Multi-select resize: anchors shown, per-node scale→size conversion, text fontSize scales, one undo frame across both stores
- [x] Shift keeps aspect ratio (forced with text/images in selection); Alt scales around the centre
- [x] Rotation handle with 45° snaps for shapes and images, persisted on the node and round-tripped
- [x] Selected strokes scale and rotate with the selection (proxy bbox + transformStrokes in the draw store)
- [x] SRS REQ-CANVAS-031..035 and E2E T191; typecheck, lint, full Playwright green, commit

### v0.70.1 — Object snapping on by default — Shift bypasses, screen-constant threshold, equal-gap guides (2026-09-02 · 767/767 green) (COMPLETE)
> Alignment snapping existed but only while holding Shift, its 8px threshold was in canvas units so it vanished when zoomed out, and there was no equal-spacing snap. Excalidraw snaps by default at 8 screen px / zoom, lets a modifier bypass, and adds centre-in-gap and equal side-gap snaps with gap guides. Ctrl+drag already means duplicate here, so Shift becomes the bypass.
**Goal:** Dragging anything lines up with its neighbours by default, at any zoom, including equal spacing, and one persisted setting turns it off.
- [x] snapToObjects setting (default on, persisted) with a settings-panel toggle; Shift during drag bypasses; single gate helper for all drag handlers
- [x] Snap threshold = 8 screen px / viewport scale
- [x] Equal-gap snaps (centre-in-gap, equal side gaps) with tick guides; pure helper
- [x] SRS REQ-CANVAS-036..039 and E2E T192; typecheck, lint, full Playwright green, commit

### v0.71.0 — One undo history across nodes, strokes and scrolls (2026-09-02 · 770/770 green (coordinator run)) (COMPLETE)
> Two independent snapshot histories (canvas store for nodes, draw store for strokes) were routed by the active tool in undoOps.ts, so drawing, switching to select and pressing Ctrl+Z undid the wrong thing or nothing, and cross-store gestures were only atomic when someone remembered undoBatchStartFull. Excalidraw keeps one History with one undo and one redo stack for everything.
**Goal:** Ctrl+Z and the top-bar button undo the most recent change whichever store it touched, in reverse chronological order, with frames that share array references instead of deep copies.
- [x] useHistoryStore: single undo/redo stack of {nodes, strokes, scrolls} frames by reference (structural sharing), depth-counted batching, MAX 100
- [x] Both stores record into it; per-store stacks, undoBatchStartFull and tool routing in undoOps.ts removed; in-place mutations audited and made immutable
- [x] Ctrl+Z / Ctrl+Shift+Z / Ctrl+Y and the top-bar button use canUndo/canRedo from the history store, tool-independent; selections pruned after undo
- [x] SRS REQ-CANVAS-011 rewritten, REQ-CANVAS-040..042 added, E2E T193; T57/T134 stay green; typecheck, lint, full Playwright green, commit

### v0.72.0 — Arrows bind to shapes and follow them (2026-09-02 · 773/773 green) (COMPLETE)
> Arrows and lines were two loose points; nothing tracked the shape an arrow pointed at, so moving a box left its arrows behind — the biggest gap against Excalidraw for diagramming. Excalidraw's model: an arrow carries startBinding/endBinding { elementId, fixedPoint }, a bindable shape carries boundElements, binding happens on pointer up within a small distance of a shape, endpoints are recomputed whenever the shape moves, resizes or rotates, and deleting either side cleans up the other.
**Goal:** Release an arrow endpoint near a shape and it snaps to the outline and stays attached through move, resize and rotation; drag it away or delete the shape and it becomes free again.
- [x] Data model: startBinding/endBinding {elementId, fixedPoint} on arrows and lines, boundElements on bindable nodes; pure helpers in arrowBinding.ts (outline points per shape kind, fixedPoint ↔ anchor, recomputeBoundArrows)
- [x] Bind on release within 12 screen px of a bindable outline (hint outline while hovering), snap endpoint to outline, unbind when dragged away
- [x] Bound endpoints follow move (single/multi-drag), transform end and bridge updates inside the same history batch; body drag unbinds both ends
- [x] Cleanup on delete either side; copy/paste and Ctrl+drag duplicate drop bindings to nodes outside the copied set; save/load round trip
- [x] SRS REQ-SHAPE-021..025 and E2E T194; typecheck, lint, full Playwright green, commit

### v0.73.0 — Whiteboard small wins — keyboard nudge, diamond, opacity, marquee on select + hand tool (2026-09-02 · 779/779 green (grok-4.6 build, coordinator run)) (COMPLETE)
> Showcase for v0.69.0–v0.73.0 (before/after from the running app, real test numbers): https://claude.ai/code/artifact/fa13d083-9894-40b1-8f1f-f00dce47d395
> Four small Excalidraw parity gaps: no arrow-key nudging (and Ctrl+T/D/E/L switched tools), no diamond shape, no opacity on shapes/images/strokes, and region selection needed the separate L tool because select-tool background drag panned. Excalidraw and every mainstream whiteboard use background drag for marquee and Space / middle button / hand tool for pan. DECISION TO VETO: this rewrites REQ-CANVAS-002 (pan) — left-drag on empty canvas now marquee-selects; pan via Space+drag, middle button, hand tool (H), wheel, touch drag.
**Goal:** The select tool behaves like Excalidraw's: drag to marquee, arrows to nudge, and the shape palette gains diamond and opacity.
- [x] Arrow keys nudge nodes and strokes by 1 (Shift 10), one history entry per press; Ctrl+T/D/E/L no longer switch tools
- [x] Diamond shape type: toolbar, render + hit rect, binding outline, round trip
- [x] Opacity (0–100) on shapes, images and strokes via their toolbars, rendered as Konva opacity, persisted
- [x] Select-tool background drag = marquee; pan via Space+drag, middle button, hand tool (H), wheel, touch; REQ-CANVAS-002/013 rewritten and affected specs updated
- [x] SRS REQ-CANVAS-043/044, REQ-SHAPE-026/027, E2E T195; typecheck, lint, full Playwright green, commit

### v0.73.1 — Ship v0.73.0 — application release (GitHub release + Pages) (2026-09-02 · v0.73.0 live on GitHub Releases + Pages) (COMPLETE)
> Application-only release of the Excalidraw-parity program (v0.68.0–v0.73.0). MCP package unchanged, stays at powerscroll-mcp@0.67.1 on npm and the Registry. Follows docs/RELEASING.md: version bump, proportional checks, template rebuild, full local Playwright campaign, template smoke, commit, push, annotated tag, verify release assets and Pages, update the deployment ledger.
**Goal:** v0.73.0 is downloadable from GitHub Releases with all three assets, Pages serves 0.73.0, the in-app update resolves the tag-pinned template, and DEPLOYMENTS.md reflects observed state.
- [x] Classify: app-only (powernote-mcp unchanged since 6b0661f); bump src/version.ts + root package.json/lock to 0.73.0
- [x] Proportional checks: typecheck, lint, build:template, MCP package tests, test:bridge
- [x] Full local Playwright campaign on the release candidate + template and dev-app smoke (canvas, bridge, no console errors)
- [x] Commit dist-template + version + PLAN; push main; create and push annotated tag v0.73.0
- [x] Verify GitHub release (non-draft, 3 assets with digests), Pages from the release commit, live app reports 0.73.0, in-app update resolves the tag-pinned template
- [x] Update docs/DEPLOYMENTS.md from observed state; commit and push

### v0.74.0 — Ink integrity — no full-length taper, stable geometry through zone erase (2026-09-02) (COMPLETE)
> User feedback 2026-09-02: the start of a freehand stroke fades away the longer it gets (perfect-freehand `taper: true` spans the whole stroke), and zone-erasing part of a stroke deforms the survivors (re-tapered, re-streamlined from raw points). Fix the taper, bake stroke geometry at commit, cut baked geometry.

- [x] Remove the full-length taper from INK_OPTIONS (round caps, taper 0) so a long stroke's start stays as wide as its middle — REQ-DRAW-022
- [x] Bake stroke geometry at commit (streamlined points + per-point pressures, `baked` flag); legacy strokes render unchanged — REQ-DRAW-023
- [x] Zone eraser cuts baked geometry so survivors coincide with the original ink away from the cut — REQ-DRAW-024
- [x] T196 tests/draw/196-ink-integrity.spec.ts + SRS_DRAW rows 022–024
- [x] Coordinator: typecheck, lint, affected specs, commit

### v0.74.1 — Shape tool flow — digit shortcuts on the shape bar, back to select after creation (2026-09-02) (COMPLETE)
> User feedback 2026-09-02: Excalidraw's "keyboard digit = tool" on the floating shape bar, and returning to the select tool (new shape selected) as soon as a shape is drawn, because the next thing people do is move it or label it.

- [x] Digits 1–6 select shape types in bar order (global, not while typing or with modifiers); digit badges on the bar buttons — REQ-SHAPE-028
- [x] Committing a shape returns to the select tool with the new shape selected — REQ-SHAPE-029
- [x] T197 tests/shapes/197-shape-tool-flow.spec.ts + SRS_SHAPES rows 028/029; update specs that chained shape creations
- [x] Coordinator: typecheck, lint, affected specs, commit

### v0.75.0 — Shape labels — centered text inside closed shapes (2026-09-03) (COMPLETE)
> User feedback 2026-09-02: double-click a shape to edit centered text inside it. Plain-text label stored in the shape's data, rendered centered and word-wrapped in the shape's inner box, edited through a textarea overlay, shape grows in height when the text needs it.

- [x] `label` on ShapeNodeData; Konva label centered and word-wrapped in the inner box per shape type, in the shape's stroke colour/opacity/rotation — REQ-SHAPE-031
- [x] ShapeLabelEditor textarea overlay: double-click or Enter opens, TextEditor key semantics, empty text removes, one history entry — REQ-SHAPE-030
- [x] Shape grows in height when the committed label overflows its inner box; never shrinks — REQ-SHAPE-032
- [x] T198 tests/shapes/198-shape-labels.spec.ts + SRS_SHAPES rows 030–032
- [x] Coordinator: typecheck, lint, affected specs, commit

### v0.75.1 — Arrow binding controls — Ctrl bypass and anchor-point preview (2026-09-03) (COMPLETE)
> User feedback 2026-09-02: a modifier to place arrow endpoints without binding (Ctrl/Cmd, Excalidraw parity) and a live preview of the exact anchor point the endpoint will snap to.

- [x] Ctrl/Cmd held while placing or dragging an endpoint suppresses binding (no hint, no binding, exact placement) — REQ-SHAPE-033
- [x] BindingHint component: dashed target outline plus live anchor-point dot at the exact attach point, used by creation and endpoint drag — REQ-SHAPE-034
- [x] T199 tests/shapes/199-binding-controls.spec.ts + SRS_SHAPES rows 033/034
- [x] Coordinator: typecheck, lint, affected specs, commit
- [x] Round-2 wrap-up: full Playwright campaign, template smoke test, showcase artifact with real captures

Showcase v0.74.0–v0.75.1 (whiteboard feedback round 2, real before/after captures): https://claude.ai/code/artifact/2e55b6ad-d90f-4038-84ec-18b6b8b70597

### v0.76.0 — Storefront redesign — the landing page is a canvas of scrolls (2026-09-05 · 793/793 green · showcase: https://claude.ai/code/artifact/b54308c0-9811-4d5e-ab8c-6c0bc0017970) (COMPLETE)
> Design pass on site/ (GitHub Pages storefront), 2026-09-05. The v0.67 page was the templated look: cream paper, tight-tracked sans, terracotta accent as decoration, hard offset shadows, numbered promise cards. Replace it with an identity drawn from the app's own world: named scrolls standing on the grey canvas, weighted-ink diagrams, «stereotype» badges, blue only where something is live, terracotta only for the one real hazard.
**Goal:** A storefront that could only be PowerScroll's: the hero is a live canvas with three resizable scrolls, every product claim is backed by a capture from the running app, and the page reads in the product's own vocabulary.
- [x] Design plan reviewed against the three AI-default looks: palette from src/diagram/tokens.ts plus the app's selection blue as the only live colour; Recursive (variable, casual and mono axes) for display and utility, Inter (the product's face) for body; hero as a canvas of scrolls
- [x] Rewrite site/index.html and site/styles.css: hero canvas with three resizable scrolls (drag handle on the title band, keyboard arrows), weighted-ink inline SVG diagrams (how it works, inside the file), agents section with the real tool table, network table with the single FAULT-marked hazard, FAQ, bookend scroll CTA
- [x] Capture real screenshots from the running app through a temporary in-repo Playwright script (state via __POWERNOTE_BRIDGE__ / __POWERNOTE_STORES__, element-clipped, 2x) into site/assets; delete the script afterwards
- [x] docs/SRS_SITE.md with REQ-SITE-001..005 and T200 tests/site/200-storefront.spec.ts (hero scrolls present and resizable, primary actions point at ./app/ and the release download, metadata intact, no console errors)
- [x] Verify: T200 green, full Playwright suite green, npm run dev smoke test, storefront rendered at desktop and mobile widths and inspected
- [x] Showcase artifact with real before/after captures of the old and new storefront, verification numbers included; commit

### v0.77.0 — Brand mark — the scroll glyph (planning) (committed 2026-10-14 in 06f8246) (COMPLETE)
> User feedback 2026-09-05: the "scroll" in PowerScroll is meant as the old-times scroll (parchment, papyrus), and the mark should say so. The current mark is a blue tile with a letter P. Direction agreed in conversation: draw the scroll's geometry, not its texture; keep ink on paper and the blue tile; no beige parchment, nothing that dies at 16 px.
**Goal:** A mark that reads as a scroll at 16 px and carries across favicon, app tile, nav rail and storefront wordmark. User picks from a rendered prototype before anything ships.
- [x] Visual prototype: four candidate marks (rolled-top sheet, side-view parchment, two scrolls on the canvas, P with the curl as its bowl) rendered from vectors at 16/24/32/64 px, on the blue app tile, in the nav rail and beside the wordmark, next to the current icon; published as an artifact for the user to pick
- [x] After the pick: replace public/favicon.svg, public/icons 192/512, manifest, the storefront brand and social preview, and the nav-rail top glyph; SRS_SETTINGS REQ-SETTINGS-017 (manifest icons) gets a test reference update
- [x] Pick (user, 2026-09-05): A, the page with its foot still rolled, after Lucide's scroll glyph. B, C and D dropped
- [x] Header prototype (v0.78.0) reuses the mark's roll end as the active-scroll indicator, so the two rollouts should ship together

### v0.78.0 — Scroll header — the band as the roll (planning) (committed 2026-10-14 in 06f8246) (COMPLETE)
> User request 2026-09-05, after picking mark A: "design a new header for the scrolls". Captures of the current header show what is weak: resting and held are pixel-identical (REQ-SCROLL-024 not visibly met), the 2 px active tick and grey grip are near-invisible, the width badge lands on the neighbour's content, the rename input jumps out of the band, the band scales with zoom so titles are 9 px at 58 %, and nothing about it says scroll.
**Goal:** A header that says scroll, marks the active one unmistakably, visibly floats when held, keeps its readout inside the band, renames in place, and stays readable at every zoom.
- [x] Prototype: current header captured from the running app in five states (resting, active on the other scroll, resizing, held, renaming); three directions (A the roll with the mark's roll end as the active indicator, B the tab, C the ruled heading) drawn at the app's values in the same states; published for the user to pick — https://claude.ai/code/artifact/eaecc820-47a2-4390-9718-eb919902a1a6
- [x] After the pick: ScrollHeaders.tsx and pageLayout constants (band shape, roll end as active indicator, readout inside the band, in-place rename, held rule and shadow, screen-constant size); new REQ-SCROLL rows for screen-constant sizing and the in-band readout; T152/T186 updated plus a state-by-state test; showcase with real captures
- [x] User leaned to C but found it flat; live prototype of C in motion published (large title at rest, condenses when held, content fades into the band, progress rule, active spine, readout in band, rename in place) — https://claude.ai/code/artifact/a05cba64-14a9-4795-a4ce-77b722e31d1a

### v0.76.1 — Hosted demo notebook — scrolls and the open canvas, generated from the real app (2026-09-05 · T203 2/2 · demo assembled from the rebuilt template opens with 0 console errors) (COMPLETE)
> User request 2026-09-05: update the demo content on GitHub Pages so that content fits the scrolls and the demo showcases scrolls as well as the general canvas. The old demo was two near-empty scrolls and a page with a single paragraph.
**Goal:** A demo notebook that opens clean, shows named scrolls doing real work, shows the open canvas, and is produced by driving the app rather than by hand.
- [x] site/demo-workspace.json regenerated by driving the app through the bridge (rename_notebook, create_section/page/scroll, append_block, create_diagram mermaid + plantuml, delete_block for the seeded heading) plus the canvas store for labelled shapes and bound arrows and real pen pointer events for ink; three pages: Start here (Your canvas + Agent workspace), Telemetry gateway (Requirements + Design), Whiteboard (guide style none)
- [x] Verified by assembling the Pages demo from a freshly built dist-template with scripts/build-pages-demo.mjs and opening it from disk: 0 console errors, every page captured
- [x] REQ-FILE-026 in SRS_FILE.md and T203 tests/file/203-demo-workspace.spec.ts (structure, block fit per band, opens with every page rendering and no console errors); storefront Lighthouse pass: aria-valuenow on the resize handles, fine print and hint lifted to the muted colour, site/llms.txt added and copied by pages.yml

### v0.79.0 — Autosave you can trust - linked file or browser, every change (2026-10-14) (planning) (2026-10-14 · fc7a883 · T204 9/9 with T61 · campaign 812/812) (COMPLETE)
**Goal:** Owner request 2026-10-14: "any change that is being done basically gets saved to the file if a file is linked, or in a browser cache per notebook that would be recoverable ... so that I never lose my data." Today autosave exists (serialization.ts startAutoSave, 1.5 s / 5 s) but never marks clean so it rewrites forever, keeps full notebooks in localStorage capped at 5 with quota errors swallowed (images overflow it silently), and a notebook opened from disk never writes back to its file.
- [x] Failing test first: edit, wait 6 s, assert the notebook is marked clean and the save count stops climbing (today it rewrites every 1.5 s because the flush re-dirties the store) [agent: codex+claude-opus-5.5 T204 6/6]
- [x] Recovery store per notebook in IndexedDB (stable notebook id, not filename): full workspace incl. images, no 5-entry cap, quota failure surfaced as a toast instead of console.warn; migrate the localStorage powernote-library entries once [agent: codex+claude-opus-5.5 T204 6/6]
- [x] Linked file: after every change, debounced write to the FileSystem handle; on reload where permission is 'prompt', one 'Reconnect to <file>' chip in the top bar (needs a click - browser rule) instead of silently stopping [agent: codex+claude-opus-5.5 T204 6/6]
- [x] Save status in the top bar: Saved to file / Saved in this browser / Unsaved (with reason); beforeunload prompt only when a change reached neither the file nor the browser [agent: codex+claude-opus-5.5 T204 6/6]
- [x] Recent notebooks panel lists browser-recovered notebooks and linked files together, opening either restores content and binding [agent: codex+claude-opus-5.5 T204 6/6]
- [x] SRS_FILE: supersede REQ-FILE-015/016, new rows for per-notebook recovery store, quota surfacing, reconnect chip, save status; T204 autosave spec [agent: codex+claude-opus-5.5 T204 6/6]
- [x] Smoke test: npm run dev launches with zero console errors; full Playwright campaign green [agent: claude-opus-5.5 campaign 812/812, template smoke 0 errors]
- [x] Discovered 2026-10-14: Playwright 1.58.2 expects chromium_headless_shell-1208 but only 1181/1234 are installed, so the test campaign cannot launch - run npx playwright install chromium before the first gate [agent: claude-opus-5.5]

### v0.79.1 — Shape preview while dragging (2026-10-14) (planning) (2026-10-14 · b44cc05 · shapes 68/68, T205 + text 107/107) (COMPLETE)
**Goal:** Owner report 2026-10-14: "if I draw a rectangle, while I click and drag, there is no preview of the shape ... It's only when I release the click that the shape appears." A preview exists (useShapeCreation setShapePreview) but is painted as the first child of the nodes layer, so every block under the drag covers it, at 60% opacity with a near-transparent fill; arrows preview with no head.
- [x] Failing test first: shape tool, pointer down over a text block, move 120 px, assert the preview pixels are visible on top of the block before pointer up (composited pixels, not store state) [agent: codex+claude-opus-5.5 b44cc05]
- [x] Paint the preview above all nodes (after sortNodesForPaint, beside SnapGuides) in the shape's real stroke colour and width, full opacity, dashed outline; arrows and lines preview with their head [agent: codex+claude-opus-5.5 b44cc05]
- [x] Shape tool gets a crosshair cursor instead of the default arrow [agent: codex+claude-opus-5.5 b44cc05]
- [x] Keep move cost flat: preview in its own small layer so pointermove does not re-render every CanvasNode [agent: codex+claude-opus-5.5 b44cc05]
- [x] SRS_SHAPES row for live preview above content; T205 spec [agent: codex+claude-opus-5.5 b44cc05]
- [x] Smoke test: npm run dev launches with zero console errors; affected specs green [agent: codex+claude-opus-5.5 b44cc05]

### v0.80.0 — Freehand ink back to the pre-Excalidraw renderer, precise pen cursor (2026-10-14) (planning)
**Goal:** Owner request 2026-10-14: the perfect-freehand drawing (v0.69.1, v0.74.0) is "disturbing and disforming the shape ... the movements that I do with the pen don't reflect properly on the canvas. We have to revert that change and get back to a normal drawing style, like it was before." Only change: the drawing cursor must feel "very precise and accurate".
- [x] Restore the pre-5ccecf7 renderer: Konva Line (tension 0.3, round caps/joins) for mouse and finger, the pressure ribbon only for real pen pressure; stop baking at commit; live ink uses the same renderer so the stroke does not change shape on release [agent: codex+claude-opus-5.5 f023fae draw+shapes 94/94]
- [x] Data compatibility: strokes saved with baked:true keep loading; their simulated pressures are ignored so they draw as constant-width lines (veto-able: pen strokes drawn during v0.69-v0.78 lose their width variation) [agent: codex+claude-opus-5.5 f023fae draw+shapes 94/94]
- [x] Record pressures only when pointerType is pen, so the renderer never guesses where pressure came from again [agent: codex+claude-opus-5.5 f023fae draw+shapes 94/94]
- [x] Zone erase cuts raw points again; stroke eraser and transformer unchanged (they never used the outline); drop perfect-freehand from package.json [agent: codex+claude-opus-5.5 f023fae draw+shapes 94/94]
- [x] Precise pen cursor: native CSS cursor (SVG data URL) instead of the Konva dot that trails the pen by a frame - 1 px ring at the real pen width at the current zoom plus a centre point on the exact hotspot; regenerated on width/colour/zoom change; hidden ring below 4 px [agent: codex+claude-opus-5.5 f023fae draw+shapes 94/94]
- [x] Supersede REQ-DRAW-020..024; rewrite T190/T196, update T135 and T81; new spec T206 for renderer + cursor [agent: codex+claude-opus-5.5 f023fae draw+shapes 94/94]
- [ ] Smoke test: npm run dev launches with zero console errors; draw specs green; owner draws with the pen and confirms - fixed f023fae, awaiting owner verification

### v0.81.0 — Settings as a full overlay (2026-10-14) (planning) (2026-10-14 · released v0.81.0 @925bf61 · 812/812 · showcase https://claude.ai/artifact/FCNM5qiqaf5JkRGapEZNEu) (COMPLETE)
**Goal:** Owner request 2026-10-14: replace the tiny pop-up on the left with "a full view overlay, not covering the entirety of the screen, but maybe 80% ... a pop-up overlay with a cross at the top right to close it and a proper layout for the settings." Owner picks the visual direction from drafts first.
- [x] Drafts: today's panel captured from the running app plus three directions at 80% of the window (A side index, B one sheet, C scrolls grouped by where a setting is kept) - https://claude.ai/artifact/X3Ef53PRNxGMerWLAgFgaF [agent: claude-opus-5.5]
- [x] Owner picks a direction: A, but as one continuously scrolling page like VS Code settings, not tabs (2026-10-14) [agent: claude-opus-5.5 f2413b1]
- [x] SettingsOverlay: 80% x 80% dialog, backdrop, close cross top right, Esc and backdrop click close, focus trapped and returned to the gear; every existing data-testid kept so T85/T101/T133 and the settings specs keep working [agent: claude-opus-5.5 f2413b1]
- [x] Saving & recovery section wired to v0.79.0's save status [agent: claude-opus-5.5 T204 6/6]
- [x] SRS_SETTINGS rows for the overlay (size, close affordances, focus); T207 spec [agent: claude-opus-5.5 f2413b1]
- [x] Showcase artifact with real captures, light and dark; smoke test: npm run dev launches with zero console errors; full Playwright campaign green [agent: claude-opus-5.5 812/812, showcase https://claude.ai/artifact/FCNM5qiqaf5JkRGapEZNEu, 06f8246]
- [x] Owner 2026-10-14: 'continue with all the features until you are able to release ... I will test after the release'. Commit the finished but uncommitted v0.77.0 brand mark and v0.78.0 scroll header work on its own after the full campaign [agent: claude-opus-5.5 812/812, showcase https://claude.ai/artifact/FCNM5qiqaf5JkRGapEZNEu, 06f8246]
- [x] Release v0.81.0 (app-only, docs/RELEASING.md): version 0.81.0 in src/version.ts + package.json/lock, build:template, typecheck, lint, MCP package tests, bridge tests, template smoke; commit dist-template; push main; tag v0.81.0; verify GitHub release assets, Pages and the in-app update path; update docs/DEPLOYMENTS.md [agent: claude-opus-5.5 tag v0.81.0 @925bf61, release 3 assets, Pages+CI green, ledger e58d167]

### v0.82.0 — Scroll visuals - header card apart from the body, new page separators (2026-10-14) (planning) (2026-10-14 · b04896a · 826/826) (COMPLETE)
**Goal:** Owner request 2026-10-14: the inter-page separators are "very bad" and need a redesign; the scroll title is not readable while scrolling because content shows through it ("if I'm scrolling on a black background or black image, then I don't see the title"). Keep the progress bar. "Split the scroll title from the main scroll itself ... a tiny separated card at the top, a little bit rounded like it is in VS Code, a tiny separation between the scroll title and the scroll body. And when you scroll, only the scroll body actually scrolls and not the scroll title." Maybe centre the title. Visual drafts first.
- [x] Capture today's scroll header and page separators from the running app (resting, scrolled over dark content, page break) [agent: claude-opus-5.5 https://claude.ai/artifact/WXeWwRwo5tTzikanN6LiKr]
- [x] Visual drafts: header card detached from the body (rounded, VS Code-like), opaque, pinned while only the body scrolls; title alignment options; separator options - published for the owner to pick [agent: claude-opus-5.5 https://claude.ai/artifact/WXeWwRwo5tTzikanN6LiKr]
- [x] Owner picks a direction: S1 (title left, 2026-10-14); separators not specified - A sheet gap, the recommended default [agent: owner]
- [x] Header card as HTML above every canvas layer (text blocks z1, Gantt/diagram/image controls z10, strokes): opaque, rounded, separated from the body by a small gap; an opaque mask hides band content under the card and the gap while pinned, so only the body scrolls visibly; progress bar kept [agent: codex+claude-opus-5.5 b04896a scroll/canvas/text/hierarchy 307/307]
- [x] Title alignment per the owner's pick (left or centred); page counter on the card [agent: codex+claude-opus-5.5 b04896a scroll/canvas/text/hierarchy 307/307]
- [x] Page separators per the owner's pick (A sheet gap, B margin tick, C labelled hairline) replacing the faint #ededed line in scroll mode [agent: codex+claude-opus-5.5 b04896a scroll/canvas/text/hierarchy 307/307]
- [x] SRS_SCROLL rows (supersede REQ-SCROLL-024/033..038 as needed); T208 asserts composited pixels: title readable over a dark block and over a text block [agent: codex+claude-opus-5.5 b04896a scroll/canvas/text/hierarchy 307/307]
- [x] Showcase with real captures; smoke test: npm run dev launches with zero console errors; full campaign green [agent: claude-opus-5.5 campaign 826/826, template smoke 0 errors, showcase https://claude.ai/artifact/JGnyn7hseubHgowozSZthS]

## v0.83 — Boards - a Kanban page type your agents work on
> Owner request 2026-10-14: a new page type next to the canvas and scrolls - a Kanban board with To do / In progress / Waiting for feedback / Done, Trello/Planner-style cards that open in an overlay with details and notes, and full MCP control so several named agents (like powerboard names) can claim, move and update cards; the board is the owner's live dashboard of what each agent is doing.

### v0.83.0 — Board design and feature plan (2026-10-14) (planning) (2026-10-14 · design approved) (COMPLETE)
**Goal:** Owner request 2026-10-14: "come up with a visual design, with a feature plan, and submit it to me" for a Kanban board page type with four columns (To do, In progress, Waiting for feedback, Done), cards that open in an overlay with details and notes, named agents visible on the cards, and live updates as agents move work.
- [x] Visual design (board page, card overlay) and feature plan (data, 12 agent tools, iterations) published - https://claude.ai/artifact/WXeWwRwo5tTzikanN6LiKr [agent: claude-opus-5.5]
- [x] Owner approves the design and the plan - approved 2026-10-14 with active highlighting added; board is its own page type without drawing (owner); defaults taken where unanswered: third column 'Waiting for feedback', a question required to move there, free-text agent names; owner: 'implement both, release when done' [agent: owner]

### v0.83.1 — Board page kind, four columns, drag and drop (planning) (2026-10-14 · 53cc66f) (COMPLETE)
**Goal:** A notebook page can be a board: Page.kind 'board' (absent = canvas, no migration) with To do / In progress / Waiting for feedback / Done; AppShell shows the board view instead of the canvas; cards drag between and within columns with mouse, pen and finger; quick add per column; Board in the sidebar add menu.
- [x] Page.kind board + BoardData, boardOps, Board in the add menu (opens at once), BoardView with four columns, quick add, pointer drag and drop + Alt+Arrow, question prompt for Waiting for feedback, activity panel; SRS_BOARD; T209 [agent: codex+claude-opus-5.5 53cc66f board/hierarchy/file 140/140]

### v0.83.2 — Card overlay - details, checklist, notes, history (planning) (2026-10-14 · 53cc66f) (COMPLETE)
**Goal:** Clicking a card opens it in an overlay (Trello/Planner style): editable title, Markdown description, labels, status and assignee, checklist, a signed notes thread with reply, and the card's history; Esc or the cross closes it.
- [x] Card overlay per B2: two columns, status/assignee/labels chips, Markdown description, checklist, signed notes thread with Reply and Reply-and-move, history sidebar; T210 [agent: codex+claude-opus-5.5 53cc66f board/hierarchy/file 140/140]

### v0.83.3 — Agent tools for boards over MCP (planning) (2026-10-14 · 37fd929) (COMPLETE)
**Goal:** Agents get full control of boards through the bridge: board_list, board_create, board_read, card_create, card_get, card_update, card_claim/card_release, card_move (Waiting for feedback requires a question), card_note, card_check, agent_status, board_updates; every write takes me (agent name, powerboard convention) and is recorded on the card and in its history.
- [x] 14 MCP board tools with me/actor attribution, card by number, question rule, board_updates long-poll; board commands never switch the owner's page; T211, MCP board-tools tests, SRS_BOARD/SRS_AGENT [agent: grok-4.6+claude-opus-5.5 37fd929 board+agent 126/126, MCP 8/8, bridge all passed]

### v0.83.4 — Live board - agents strip, activity, feedback loop (planning)
**Goal:** The board is a live dashboard: the agents strip shows each connected agent (from the MCP hub, new server-to-app presence frame) and the card it is on, the activity panel lists every change live, changed cards flash, the Needs me filter lists cards waiting on the owner, and board_updates (long-poll with a cursor) returns the owner's replies and moves to agents.
- [ ] Owner request 2026-10-14: 'active highlighting when an agent is working on a ticket'. A card is active while its assignee agent has acted on it (any board tool on that card, or agent_status naming it) in the last 60 s: ring and soft glow in the agent's colour, a slow pulse (static under prefers-reduced-motion), 'working now' with the agent's name on the card face; the agent's chip in the strip pulses too; the highlight fades out when the agent goes quiet or every agent disconnects - implemented 37fd929, awaiting owner verification
- [x] SRS row for the active state (60 s window, fade, reduced motion) and its T212 assertions [agent: grok-4.6+claude-opus-5.5 37fd929 T212 2/2]
- [x] agents presence frame from the hub, useAgentPresenceStore, agents strip, live activity dot, change flash for others' edits, Needs me badge; T212 [agent: grok-4.6+claude-opus-5.5 37fd929 board+agent 126/126]

### v0.84.0 — Release - scrolls redesign and boards, app and powerscroll-mcp together (planning) (2026-10-14 · released v0.84.0 @f0f52d2) (COMPLETE)
**Goal:** Coordinated release per docs/RELEASING.md: app v0.84.0 and powerscroll-mcp with the board tools (npm then MCP Registry; owner signs in for npm and the Registry).
- [x] App v0.84.0: version synced, dist-template rebuilt (2,666,755 bytes), typecheck, lint 0 errors, full campaign 826/826, template smoke from disk 0 errors, showcase https://claude.ai/artifact/JGnyn7hseubHgowozSZthS; push main, tag v0.84.0, verify release assets, Pages and update paths; ledger [agent: claude-opus-5.5 tag v0.84.0 @f0f52d2, release 3 assets, CI+Pages green, live 0.84.0, ledger c484a8b]
- [x] powerscroll-mcp npm + MCP Registry publish - superseded: 0.68.0 never published; the board tools now ship as 0.69.0 (tracked in v0.85.0 task 5) [agent: claude-opus-5.5 superseded by 0.69.0]

### v0.85.0 — Board follow-ups - agents leave, clear Done, spotlight an agent's cards (2026-10-14) (2026-10-14 · released v0.85.0 @66ed75d · 838/838) (COMPLETE)
**Goal:** Owner request 2026-10-14: "when agents are connected to the notebook, they never go out and they don't have themselves the ability to go out from the list of active agents"; "in my done column ... I want to clean it up, remove the tasks because it's done"; "if I click on that agent, it highlights all the tasks on which this agent is working or all the tasks that this agent has created". Then push and release.
- [x] Agents leave the strip: chips come from board activity only (not every connected MCP process label, which today keeps them forever); a name leaves on agent_leave (new MCP tool), when its process disconnects (label match), when the owner dismisses its chip, or after 30 min of silence; acting again brings it back; leaving ends its active highlight [agent: grok-4.6+claude-opus-5.5 ddb5b44 board+agent 140/140, campaign 838/838, MCP 9/9]
- [x] Clear Done: 'Clear done' on the Done column archives every done card (inline confirm, count); 'Archive' in the card overlay; an Archived view in the board header restores cards; archived cards leave the columns, counts and board_read (unless asked); events archived/restored; MCP card_archive / card_restore [agent: grok-4.6+claude-opus-5.5 ddb5b44 board+agent 140/140, campaign 838/838, MCP 9/9]
- [x] Agent spotlight: clicking an agent chip highlights the cards assigned to or created by that agent and dims the rest; click again, Esc or another chip changes it [agent: grok-4.6+claude-opus-5.5 ddb5b44 board+agent 140/140, campaign 838/838, MCP 9/9]
- [x] SRS_BOARD / SRS_AGENT rows; T213 (leave), T214 (archive and clear done incl. save-reopen), T215 (spotlight); MCP package tests [agent: grok-4.6+claude-opus-5.5 ddb5b44 board+agent 140/140, campaign 838/838, MCP 9/9]
- [x] Release: app 0.85.0 done (tag v0.85.0 @66ed75d, release 3 assets, CI + Pages green, live 0.85.0, ledger 1715241, showcase https://claude.ai/artifact/SgUM2wqX4DXMioA93KEzC5); MCP publish superseded by powerscroll-mcp 0.70.0 (v0.86.0 task 4) [agent: claude-opus-5.5 66ed75d]

### v0.86.0 — Board - collapsible activity panel, agents must name themselves (2026-10-14)
**Goal:** Owner request 2026-10-14: "the activity panel, I need to be able to collapse it"; "we should not generate random agent names. Whenever an agent wants to connect, we should mandate that the agent tells us the name ... right now I see dozens of agents which are connected and I'm suspecting that it's all the same one, just connecting and reconnecting over and over. So in the API we need to request that the agents provide their names."
- [x] Activity panel collapses to a slim rail (toggle in its header, live dot and unread count on the rail, columns take the space); state remembered on this device [agent: claude-opus-5.5 377a9ef board+agent 143/143, campaign 841/841, MCP 13/13]
- [x] No more generated agent names: the MCP server drops the agent-<random> fallback; every board write tool (and agent_status, agent_leave) requires me unless POWERNOTE_AGENT_NAME is set, with a clear error telling the agent to pass its name; the app rejects actor names that look auto-generated (agent- + 8 hex) and the presence frame lists unnamed processes as one 'unnamed' entry, never as chips [agent: claude-opus-5.5 377a9ef board+agent 143/143, campaign 841/841, MCP 13/13]
- [x] SRS rows (supersede the me-default rows); T216 (collapse), T217 (names required); MCP tests [agent: claude-opus-5.5 377a9ef board+agent 143/143, campaign 841/841, MCP 13/13]
- [ ] Release: app 0.86.0 DONE (tag v0.86.0 @817bbd5, release 3 assets, CI + Pages green, live 0.86.0, showcase https://claude.ai/artifact/9nsGoEVrPEbubPT6rgjS5P); powerscroll-mcp 0.70.0 npm + MCP Registry still open - needs the owner's npm login (npm whoami 401)

### v0.86.1 — Board - card edits saved on close, not per keystroke (2026-10-14) (COMPLETE)
**Goal:** Owner report 2026-10-14: "while I was typing, I just noticed that on every letter, it created a new entry in the history of that task ... whatever the user types should be saved whenever the user closes the window ... but not on every letter."
- [x] Owner report 2026-10-14: typing in a card's title/description/assignee wrote one history entry per letter [web]. Card overlay keeps title, description and assignee as drafts; they are saved once when the card closes (X, Escape, backdrop, Archive, leaving the board, tab hidden), as one 'updated' entry plus at most one claim/release; Enter in title/assignee only leaves the field [agent: claude-opus-5.5 T218 fails on old code (37 events) and passes on new; campaign 843/843]
- [x] Card history and activity list collapse runs of 'updated' by the same actor on the same card into one line, so boards already flooded by the old behaviour read cleanly [agent: claude-opus-5.5 T218 fails on old code (37 events) and passes on new; campaign 843/843]
- [x] SRS row (REQ-BOARD-029) + T218 reproducing the symptom: type a title letter by letter, history gains no entry until close, then exactly one [agent: claude-opus-5.5 T218 fails on old code (37 events) and passes on new; campaign 843/843]
- [x] Release v0.86.1 (full campaign, smoke, showcase) [agent: claude-opus-5.5 tag v0.86.1 @2f54a88; Build&Release, CI, Pages green; live 0.86.1; release 3 assets; showcase https://claude.ai/artifact/Q9GEuhbn2GrV2oxPtgZMbc]

### v0.87.0 — Text blocks - formatting that respects lists (2026-10-16)
**Goal:** Fix the list bugs and make text blocks a modern, robust editor.
- [ ] Owner report: Ctrl+B on a list row breaks the list - awaiting owner check
- [ ] Owner report: a lone dash row makes the row above a heading - awaiting owner check
- [x] Requirements and tests reproducing both list bugs [agent: claude]
- [x] Update the powerscroll, powerspawn and powerboard agent servers [agent: claude]
- [x] Assess text-block editing and propose improvements [agent: claude]
- [x] Run all checks and publish the showcase [agent: claude]
- [x] New text editor that shows formatting while typing [agent: claude]
- [x] Heading shortcuts and toolbar menu for turning rows into titles [agent: claude]
- [x] List shortcuts for bullets, numbers, checklists and moving rows [agent: claude]
- [x] Ctrl+K and pasted URLs make links [agent: claude]
- [x] Pasting from web pages, Word and Google Docs keeps formatting [agent: claude]
- [x] Move existing tests to the new editor and add new ones [agent: claude]
- [x] Release v0.87.0 [agent: claude]

### v0.88.0 — Board cards - a usable checklist of subtasks (2026-10-20) (COMPLETE)
**Goal:** Board cards get subtasks, smoother dragging, a clearer sidebar and label filters.
- [x] Owner request: tickets with a checklist of subtasks on PowerScroll boards [agent: claude]
- [x] Edit a checklist item's text in place [agent: claude]
- [x] Reorder checklist items by drag and by keyboard [agent: claude]
- [x] Progress bar on the card face and in the card [agent: claude]
- [x] Requirements and tests for the checklist [agent: claude]
- [x] Run all checks and publish the showcase [agent: claude]
- [x] Release v0.88.0 [agent: claude]
- [x] Owner request: preview the subtasks directly on the card [agent: claude]
- [x] Rerun checks and update the showcase [agent: claude]
- [x] Owner request: the dragged card follows the pointer between columns [agent: claude]
- [x] Owner request: redesign the card sidebar (status, assignee) [agent: claude]
- [x] Owner request: filter the board by label [agent: claude]

### v0.88.1 — Text blocks - Escape lets go of a new block (2026-10-22)
**Goal:** Escape after placing a text block lets go of it so it can be moved.
- [ ] Owner report: Escape on a new text block does not let go of it - awaiting owner check
- [x] Requirement and failing test for the place, Escape and move flow [agent: claude]
- [x] Escape leaves editing and clears the selection [agent: claude]
- [x] Run all checks and publish the showcase [agent: claude]
- [x] Smoke test: npm run dev launches with zero console errors [agent: claude]
- [x] Release v0.88.1 [agent: claude]

## v0.89 — Text blocks - a redesign that edits like a normal editor

### v0.89.0 — Text blocks - redesign, tested from the user's side (2026-10-22)
**Goal:** Owner: "This text block needs a redesign" - formatting and editing that just work.
- [ ] Owner report: bolding selected text made the whole block bold, no unbold - fixed, awaiting owner check
- [ ] Owner report: text blocks need a redesign that just works - released, awaiting owner check
- [x] Map how text blocks behave today and every way they break [agent: claude]
- [x] Choose the editing engine and record the decision [agent: claude]
- [x] Write text block requirements from the user's point of view [agent: claude]
- [x] Failing tests for the bold trap and the standard use cases [agent: claude]
- [x] Formats toggle on and off on exactly the selected text [agent: claude]
- [x] Remove the hidden whole-block bold and italic setting [agent: claude]
- [x] Toolbar shows the format state of the selection [agent: claude]
- [x] Editing looks like the finished block, with no visible markers [agent: claude]
- [x] Exploratory user testing pass, fix what it finds [agent: claude]
- [x] Run all checks and publish the showcase [agent: claude]
- [x] Smoke test: npm run dev launches with zero console errors [agent: claude]
- [x] Release v0.89.0 [agent: claude]
- [x] Raw HTML in a text block must never run script [agent: claude]
- [x] Markdown parse and serialize for the new editor [agent: claude]
- [x] Finished block drawn from the same document as the editor [agent: claude]
- [x] New editor with commands, shortcuts and line-start shortcuts [agent: claude]
- [x] Link box, paste and copy in the new editor [agent: claude]
- [x] Migrate existing text tests to word-level selection [agent: claude]
- [x] Remove CodeMirror and the marker-based commands [agent: claude]
- [x] Typing and editing math formulas while editing a block [agent: claude]
- [x] Tab moves between table cells and adds rows [agent: claude]
- [x] Blank lines made with Enter are kept [agent: claude]
- [x] Pasted markdown text arrives formatted, Ctrl+Shift+V pastes as typed [agent: claude]
- [x] Links typed without https work; Link button shows its state [agent: claude]
- [x] Keys typed after a size or colour change are not lost [agent: claude]
- [x] Heading back to text stays out of lists; checklist rows aligned [agent: claude]
- [x] Formatting that ends next to punctuation never shows stray markers [agent: claude]
- [x] Old and agent-written markdown renders and saves as before [agent: claude]

### v0.90.0 — Board checklists - nested items, agents edit them
**Goal:** Owner: checklists nest like PowerPlan, and agents can add, edit, tick, move and remove items.
- [ ] Owner request: nested checklist items, edited by agents over MCP
- [x] Requirements and failing tests for nesting and agent edits [agent: claude]
- [x] Checklist items carry a depth; indent and outdent operations [agent: claude]
- [x] Bridge and MCP tools: add, update, remove, move, set the checklist [agent: claude]
- [x] Card overlay and card face show and edit nesting [agent: claude]
- [x] Run the checks and smoke test [agent: claude]
- [x] Release v0.90.0 [agent: claude]

### v0.91.0 — Board swim lanes by label
**Goal:** Owner: swim lanes per label; a card shows in each of its labels' lanes; always on.
- [ ] Owner request: swim lanes on boards by label
- [x] Requirements and failing tests for lanes [agent: claude]
- [x] Lanes as rows across the columns, collapsible [agent: claude]
- [x] Drag into another lane swaps the card's label [agent: claude]
- [x] Run the checks and smoke test [agent: claude]
- [x] Release v0.91.0 [agent: claude]

### v0.91.1 — Board swim lanes - stronger separation
**Goal:** Owner: lanes stand apart like Jira's, with a bar across the columns per lane.
- [ ] Owner request: stronger separation between swim lanes, closer to Jira
- [x] Lane header bar across the four columns [agent: claude]
- [x] Each lane boxed per column, board shows between lanes [agent: claude]
- [x] Run the checks and smoke test [agent: claude]
- [x] Release v0.91.1 [agent: claude]
- [x] A collapsed lane shows only its header bar (v0.91.2) [agent: claude]
- [x] Update the board showcase [agent: claude]

## v0.92 — Search - easy to find, finds everything

### v0.92.0 — Search - a visible search that finds everything (COMPLETE)
**Goal:** Owner (2026-10-28): "we don't have a search functionality in PowerScroll" - make search obvious and complete.
- [ ] Owner report 2026-10-28: "we don't have a search functionality in PowerScroll" - fixed, awaiting owner check
- [x] Agree the search scope with the owner [agent: claude]
- [x] Write search requirements from the user's point of view [agent: claude]
- [x] Failing tests for the button, scope, findings and jumping [agent: claude]
- [x] Search button in the nav rail and a scope switch [agent: claude]
- [x] Ctrl+Shift+F opens notebook search with the real key [agent: claude]
- [x] Search opens and works on board pages [agent: claude]
- [x] Find titles, board cards, shape labels and image captions [agent: claude]
- [x] Match the text as read, ignoring case, accents and markdown [agent: claude]
- [x] Results grouped by page, kind shown, every match marked [agent: claude]
- [x] Choosing a result moves the view to the block or opens the card [agent: claude]
- [x] Arrow keys and Enter move through and open results [agent: claude]
- [x] Run all checks and publish the showcase [agent: claude]
- [x] Release v0.92.0 [agent: claude]
- [x] Smoke test: npm run dev launches with zero console errors [agent: claude]

## v0.93 — Fast pages with many scrolls, lists and pen that behave

### v0.93.0 — Many scrolls stay fast; Backspace under a list; a visible pen cursor
**Goal:** Owner (2026-10-29): pages with 30-40 scrolls get slow; the second Backspace after Enter in a list brings the bullet back; in pen mode the cursor is the normal pointer.
- [ ] Owner report 2026-10-29: pages with 30-40 scrolls get slow - fixed, awaiting owner check
- [ ] Owner report 2026-10-29: Enter, Backspace, Backspace in a list brings the bullet back - fixed, awaiting owner check
- [ ] Owner report 2026-10-29: pen mode shows the normal pointer, want Excalidraw's cursor - fixed, awaiting owner check
- [x] Profile a page with 40 scrolls (5 and 20 blocks each) and find what scales with them [agent: claude]
- [x] Blocks repaint only when they change (memoised node and wrapper; tool switch no longer repaints every block) [agent: claude]
- [x] Block HTML sits in one shared layer that pans; blocks no longer reposition per frame [agent: claude]
- [x] Blocks and page sheets far outside the view are not drawn; scroll header maths in one pass [agent: claude]
- [x] Backspace at the start of a line under a list joins it onto the last row (REQ-TEXT-076, T240) [agent: claude]
- [x] Pen cursor: Excalidraw-style crosshair, never hidden by a block hover (REQ-DRAW-029, T241) [agent: claude]
- [x] Requirements and tests: REQ-CANVAS-046 (T242), REQ-TEXT-076 (T240), REQ-DRAW-029 (T241) [agent: claude]
- [x] Run all checks, smoke test, publish the showcase [agent: claude]
- [x] Release v0.93.0 [agent: claude]

### v0.94.0 — Board tree view, large pages mount only what is in view
**Goal:** Owner (2026-11-14): see a busy board as a live tree; many-scroll pages cost only what is on screen.
- [x] Measure scrolling on a page with many full scrolls [agent: claude]
- [x] Write requirements for mounting only what is in view [agent: claude]
- [x] Mount only blocks, ink and sheets near the view [agent: claude]
- [x] Draw sheet shadows without a per-frame blur [agent: claude]
- [x] Prototype board overviews until the owner picked the tree [agent: claude]
- [x] Write requirements for the board tree view [agent: claude]
- [x] Tree layout from board data, topics at the centre [agent: claude]
- [x] Canvas renderer that draws only on change [agent: claude]
- [x] Cards and Tree switch on the board page [agent: claude]
- [x] Tests for view culling and the tree view [agent: claude]
- [x] Merge with the v0.93.0 many-scroll fix released meanwhile [agent: claude]
- [ ] Owner report 2026-11-14: many-scroll page still laggy - fixed, awaiting owner check
- [ ] Owner request 2026-11-14: tree view in the board - built, awaiting owner check
- [x] Measure v0.92.0, v0.93.0 and this build on one page [agent: sonnet]
- [x] Run the release checks and the full campaign [agent: sonnet]
- [x] Publish the showcase [agent: claude]
- [x] Release v0.94.0 [agent: claude]

### v0.94.1 — Zoomed-out pages stay smooth
**Goal:** Owner (2026-11-14): at very low zoom, draw text as plain bars so the whole page stays smooth.
- [ ] Owner request 2026-11-14: draw text as bars at very low zoom
- [ ] Owner report 2026-11-14: tree does not show where agents are working
- [x] Requirements and test for text bars at low zoom [agent: sonnet]
- [x] Text blocks draw as bars below a zoom threshold [agent: sonnet]
- [x] Requirements and test for agents shown in the tree [agent: sonnet]
- [x] Highlight tasks agents are working on in the tree [agent: sonnet]
- [x] Link each agent to its task by colour and name [agent: sonnet]
- [x] Measure zoomed-out scrolling before and after [agent: sonnet]
- [x] Run the checks and the full campaign [agent: sonnet]
- [x] Update the showcase [agent: claude]
- [x] Release v0.94.1 [agent: claude]
- [x] Built and checked: text bars, agents in tree, measures, campaign, showcase [agent: sonnet]
- [x] Owner report 2026-11-14: tree zoom steps are too coarse [agent: claude]

### v0.95.0 — Card dependencies on the board (current) (ACTIVE)
**Goal:** Owner (2026-11-16): cards can depend on other cards so agents work in sequence.
- [ ] Owner request 2026-11-16: dependencies between board cards
- [x] Visual design for card dependencies on cards and tree [agent: claude]
- [x] Requirements for card dependencies on board, agent tools and tree [agent: claude]
- [x] Data model: cards wait on cards, readiness and loop check [agent: claude]
- [x] Agent tools set and respect dependencies [agent: sonnet]
- [x] Card details and card face show what a card waits on [agent: sonnet]
- [x] Tree draws arrows in a topic and links on hover [agent: sonnet]
- [x] Run the checks and the full campaign [agent: sonnet]
- [x] Showcase and release v0.95.0 [agent: claude]
- [x] Owner report 2026-11-16: tree hides tasks behind "+N more" [agent: sonnet]
- [ ] Bump and publish the agent tools package to npm
- [x] Owner report 2026-11-19: agent writes reset the open scroll and lose typing [agent: sonnet]
- [x] Owner report 2026-11-19: tree arrows run over other nodes [agent: sonnet]

## v0.96 — Agents you can see working, plans as pages
> Owner (2026-11-26): picked from the trees-and-plans mockups (https://claude.ai/artifact/LVDG4fQdqemkd1r7YEqBPx): comet motion (B), the tree stays where it is (page switch, polish only), plan page with the iteration rail (A).

### v0.96.0 — A task moves for as long as an agent works on it
**Goal:** Owner (2026-11-26): constant animation while agents work on a task. Working = in progress, held by an agent still on the board, sign of life in the last 10 min; after that the existing fault (REQ-BOARD-049) takes over.
- [ ] Owner request 2026-11-26: constant animation while an agent works on a task
- [x] Requirements: reword REQ-BOARD-020 and REQ-BOARD-055 to the held-and-alive rule; new REQ for the comet [agent: claude]
- [x] One "working" rule shared by cards and tree (replaces the 60 s window) [agent: claude]
- [x] Tree: orbiting comet in the agent's colour around each working task (option B), ~12 fps cap, in view and visible page only, still under reduced motion [agent: claude]
- [x] Cards: the ring pulse keeps running for the whole working span [agent: claude]
- [x] Tests for the rule, the comet and the 10 min hand-off to fault [agent: claude]
- [x] Run the checks and the full campaign (1,056/1,058; T191 fails on main too, T234 passed alone) [agent: claude]
- [x] Released as v0.96.1 together with the tree polish; showcase with v0.97.0 [agent: claude]

### v0.96.1 — Tree polish where it lives today
**Goal:** Owner (2026-11-26): keep the tree as the Cards | Tree switch on the board page; polish only. Candidates from the mockups, owner to confirm or drop.
- [x] Topic progress arcs (share of a topic's cards done) [agent: claude]
- [x] "Now" mark on each branch where finished work ends [agent: claude]
- [x] Ready-next notch on queued cards whose blockers are done [agent: claude]
- [x] Tests and release v0.96.1 (showcase published with v0.97.0) [agent: claude]

### v0.97.0 — Plan pages: a PLAN.md beside your boards
**Goal:** Owner (2026-11-26): plans in PowerScroll as a new page type, like boards, drawn as the iteration rail (option A). Read-only: powerplan stays the single writer of PLAN.md.
- [x] Owner request 2026-11-26: PowerPlan visualizer embedded in PowerScroll as a plan page type
- [x] Requirements: new SRS_PLAN.md (REQ-PLAN-NNN) for page kind, parsing, rail, refresh and "need you" [agent: claude]
- [x] Page kind 'plan' in data model, sidebar icon, new-page menu, search index [agent: claude]
- [x] PLAN.md parser in TypeScript matching powerplan's rules (majors, iterations, tasks, agent tags, status), with fixture tests against PowerScroll's and powerplan's PLAN.md [agent: claude]
- [x] Link a PLAN.md through the file-handle store and re-read it every few seconds; snapshot fallback where File System Access is missing [agent: claude]
- [x] Rail view: one row per major, iteration blocks sized by tasks and filled by done; current iteration open as a checklist with agent tags [agent: claude]
- [x] "N need you" for unticked Owner request / Owner report tasks [agent: claude]
- [x] Tests, run the checks and the full campaign [agent: claude]
- [x] Showcase and release v0.97.0 [agent: claude]

### v0.97.1 — Tree readability, as the mockups showed it
**Goal:** Owner report 2026-11-26: the mockups showed more board visuals than 0.97.0 has. Add what was left out: the Show switches for the four tree layers, the agent trail, the "· working" tag and the "now" word.
- [x] Owner report 2026-11-26: "You showed me more visuals improvements on the powerscroll board, and I don't see them in 0.97.0"
- [x] Show menu on the tree with four switches (topic arcs, now marks, ready next, agent trail), kept per browser [agent: claude]
- [x] Agent trail: a line in the agent's colour through the cards it finished, in order; off by default [agent: claude]
- [x] Working agents' tags read "name · working"; the word "now" beside each now mark [agent: claude]
- [x] REQ-BOARD-072, T255, checks, release v0.97.1 [agent: claude]

## v0.98 — See what changed

### v0.98.0 — Recent: only the cards that changed lately
**Goal:** Owner request 2026-11-28: a board mode that shows only recently modified tasks. Design agreed in the thread: All | Needs me | Recent, a window menu (last hour, 24 h by default, 7 days, since my last visit), the change read from the board's event log (pure reorders do not count), a "what changed" line on each card, and the tree fading unchanged cards instead of hiding them.
- [x] Owner request 2026-11-28: "a mode in PowerScroll Agent Board where we see only the recently modified tasks"
- [x] Recent filter beside Needs me, window menu, kept per browser [agent: claude]
- [x] Last change per card from the event log, reorders skipped, timestamp fallback past the log [agent: claude]
- [x] "12 min ago · agent · moved to Done" line on matching cards; empty state offers a wider window [agent: claude]
- [x] Tree: unchanged cards fade, branches stay put [agent: claude]
- [x] REQ-BOARD-073, T256, checks, release v0.98.0 [agent: claude]

## v0.99 — What each agent is doing

### v0.99.0 — Lanes: one lane per agent, what it holds now
**Goal:** Owner request 2026-12-01: a swim-lane view of the agent team, one lane per agent, showing what each agent is working on now and what it finished. Five animated prototypes were shown; the owner picked C, "Now cards": the held card spelled out on the right of the lane (context, title, the checklist item in progress, progress, elapsed time, or the question when it waits on the owner), with finished cards trailing to the left as chips that fade with age.
- [x] Owner request 2026-12-01: "every registered agent gets a swim lane ... a quick overview where I can see what each agent is working on right now"; picked prototype C
- [x] Lanes beside Cards and Tree in the board view switch, kept per browser [agent: claude]
- [x] One lane per agent that acted on the board, plus connected agents; own colour per lane (the avatar hash collides) [agent: claude]
- [x] Now card: working, needs you (question in place), quiet after 10 min, between cards [agent: claude]
- [x] Tape of finished cards from the event log, newest next to the now card, fading with age [agent: claude]
- [x] REQ-BOARD-074, T257, checks, release v0.99.0 [agent: claude]

### v0.99.1 — Lanes: only the agents at work, filters apply
**Goal:** Owner report 2026-12-01 after v0.99.0: "too many old deprecated agents are showing" in Lanes. Agreed fix: a lane only for agents connected now or active in the Recent window (24 h by default), the rest folded into an "N inactive" row, and the board's filters applied to Lanes.
- [x] Owner report 2026-12-01: "The new lanes is good, but too many old deprecated agents are showing"; "we need the recent filters as well"
- [x] Lanes for agents connected, active in the window, or waiting on the owner; the rest fold into "N inactive agents" [agent: claude]
- [x] Recent narrows the window and the finished cards; Needs me and labels narrow the lanes [agent: claude]
- [x] REQ-BOARD-075, T258, checks, release v0.99.1 [agent: claude]

### v0.99.2 — Lanes: active lanes rise to the top
**Goal:** Owner request 2026-12-03: "in lane mode, can we have active lanes pushed to the top like bubbles? Great would be that this bubble behavior is a setting for the user." Lanes waiting on the owner come first, then working, then quiet, then those holding no card; lanes glide to their new place; an "Active lanes first" switch over the lanes turns it off, kept per browser.
- [x] Owner request 2026-12-03: active lanes bubble to the top, as a user setting
- [x] Order needs → working → quiet → no card, stable within each kind, lanes glide when they move [agent: claude]
- [x] "Active lanes first" switch over the lanes, on by default, kept in the browser [agent: claude]
- [x] REQ-BOARD-076, T259, checks, release v0.99.2 [agent: claude]

### v0.99.3 — Board fills wide screens
**Goal:** Owner report 2026-12-04: "In power scroll agent board view, on a big screen the canvas is not taking up full space horizontally." The board header, agents strip, archived bar and content grid were capped at 1510 px and centred; the cap goes, so Cards, Tree and Lanes use the full width of the view.
- [x] Owner report 2026-12-04: board does not fill the width on a big screen
- [x] Drop the 1510 px cap on header, agents strip, archived bar and content [agent: claude]
- [x] REQ-BOARD-077, T260, checks, release v0.99.3 [agent: claude]

### v0.99.4 — Cards an agent creates are its own
**Goal:** Owner request 2026-12-04, asked for by his agents: "when agents are creating a card the card is now assigned to that agent, except if the card is in to-do." An agent that creates a card in In progress, Waiting or Done holds it at once; a To do card stays unassigned so anyone can pick it up. An explicit `assignee` on `card_create` still wins ("" or null leaves it unassigned).
- [x] Owner request 2026-12-04: auto-assign cards agents create, except in To do
- [x] `card_create` assigns the creating agent outside To do; explicit `assignee` overrides [agent: claude]
- [x] MCP `card_create` schema and description gain `assignee` (powerscroll-mcp 0.73.0, committed) [agent: claude]
- [x] REQ-BOARD-078, T261, checks, release v0.99.4 [agent: claude]

### v0.99.5 — Board filters: see everything in one click
**Goal:** Owner report 2026-12-04: "the controls at the top are a bit clumsy ... I have a very big board, and I was not able to see in the tree all the tasks at once. It was always showing me the recent." Cause: Recent was a sticky mode saved in the browser, shown as a third pill beside All and Needs me with its window in a separate "24 h" button, so on arrival nothing said the board was narrowed; in the Tree, unchanged cards fade to 25 % and only the changed cards' paths stay lit. Fix: the time window becomes one menu that reads "All time" or "Last 24 h" (filled and outlined when it narrows the board), Needs me becomes its own toggle that combines with it, and "Show all N" sits beside the card count whenever any filter hides cards, turning every filter off in one click.
- [x] Owner report 2026-12-04: top controls clumsy, could not see all tasks in the Tree
- [x] Time menu: All time, then the four windows; outlined while it narrows the board [agent: claude]
- [x] Needs me as an independent toggle, combinable with the window [agent: claude]
- [x] "Show all N" beside the count clears time, Needs me and labels; empty window offers both a wider window and all cards [agent: claude]
- [x] REQ-BOARD-079, T263, checks, release v0.99.5 [agent: claude]

### v0.99.6 — Tab / Shift+Tab move exactly the selected lines
**Goal:** Owner report 2026-12-04: in a note, nested bullets typed with Tab, then two lines selected and Shift+Tab, could not be indented back properly; he had to delete and retype lines. Cause: ProseMirror's lift makes the rows after the lifted lines their children, so the next Tab dragged them deeper too; a selection over two depths also lifted the shared parent instead of the selected lines. Tab / Shift+Tab are now line-based: the selected rows move one level, the rows nested under a row Shift+Tab moves come with it, nothing else moves.
- [x] Owner report 2026-12-04: "doing the Shift Tab is breaking something ... I cannot really re-indent them"
- [x] Reproduced in the app: Shift+Tab B, C to the left edge, then Tab drags D and E one level deeper per press [agent: claude]
- [x] Line-based indent engine for list rows (adjacent bullet / numbered / task lists are one run of rows) [agent: claude]
- [x] Randomized check: 26,000 Tab / Shift+Tab runs on random lists and selections (valid document, depths, text, caret, markdown round trip, Shift+Tab then Tab restores) [agent: claude]
- [x] REQ-TEXT-077, T262 (7 tests incl. an 80-step in-app stress run), checks, release v0.99.6 [agent: claude]

### v0.99.7 — Tree: newest work near the centre
**Goal:** Owner request 2026-12-04: "a mode for the tree where new agents are pushing toward the center and not outwards". Three mockups drawn in the real tree view (https://claude.ai/artifact/23kkkF8Qcsj4K6StbB3zXa); owner picked C. A Show menu switch, off by default, flips each branch: waiting and in-progress cards next to the topic, finished cards newest to oldest outward, queued cards at the rim. Each topic keeps its 3 newest finished cards at full ink; older ones fade and shrink as they move out.
- [x] Owner request 2026-12-04: newest work toward the centre; mockups A/B/C, owner pick C
- [x] Inward order in the tree layout, kept per browser with the Show switches [agent: claude]
- [x] Older finished cards faded and smaller; no "now" marks inward [agent: claude]
- [x] REQ-BOARD-080, T264, checks, release v0.99.7 [agent: claude]

### v0.99.8 — Tree: agents at the centre
**Goal:** Owner report 2026-12-05 on v0.99.7: "When activated, the agents should be operating at the center. Like sperms around an ovule/egg." In 0.99.7 the agents only moved to the start of their topic's branch, still out at the topic. Mockups (https://claude.ai/artifact/4YK8UJXF4BDVQCdXPgBEsi): A ring around the hub, B egg; owner picked A. With the switch on (renamed "Agents at the centre"), cards in progress and waiting leave their branches for one evenly spaced ring around the hub, each joined to its topic by a line; branches keep finished work newest to oldest with older cards faded, queued at the rim.
- [x] Owner report 2026-12-05: agents should operate at the centre; mockups A/B, owner pick A
- [x] Agent ring around the hub, widening so cards never overlap; tail line to the topic [agent: claude]
- [x] REQ-BOARD-080 amended, T264 updated, checks, release v0.99.8 [agent: claude]

### v0.99.9 — Tree: every agent on the ring, topics close to it
**Goal:** Owner report 2026-12-05 on v0.99.8: "Can we get the labels much closer to the center?" With agents at the centre, the topics stayed 218 out with an empty band between them and the agent ring. While the switch is on they now sit just outside the ring (108 beyond it, about 172 from the hub for up to 12 agents), names between ring and topic, branches moved in with them.
- [x] Owner report 2026-12-05: labels much closer to the centre
- [x] Owner report 2026-12-05: agents still on the outer circles; a connected agent holding a queued or finished card now joins the ring too [agent: claude]
- [x] Topic and name radii come from the layout; inward they follow the agent ring [agent: claude]
- [x] REQ-BOARD-081, T264, checks, release v0.99.9 [agent: claude]

### v0.99.10 — A demo notebook worth opening
**Goal:** Owner report 2026-12-05: "the default examples, when we load the web app on GitHub ... are really bad ... it has to showcase the feature, it has to be looking good." The hosted app opened on three canvas pages written before boards and plans existed, with a clipped diagram and a wrong shortcut (P for the pen; it is D). It now opens on Pulse, a sample project built by you and three agents, generated from `scripts/demo/` through the real bridge.
- [x] Owner report 2026-12-05: revisit the default examples and the landing page content
- [x] Demo notebook: Start here (three scrolls), Agent board, Release plan, Architecture, Standups, Onboarding sketch [agent: claude]
- [x] Pages build moves the board's clock to now at load; the clock removes itself so a save keeps real times [agent: claude]
- [x] Fix: `append_block` blocks are as wide as their scroll, not always A4 (REQ-SCROLL-046, T266) [agent: claude]
- [x] Fix: saving wrote `$$` as `$` and let `</script>` in a note end the data tag (REQ-FILE-034, T265) [agent: claude]
- [x] Landing page: agent board section, fresh captures, board tools in the table; README captures (REQ-SITE-006) [agent: claude]
- [x] REQ-FILE-026 rewritten, T203 and T200 updated, checks, release v0.99.10 [agent: claude]

### v0.99.11 — Tree: labels at the hub, agents at their label
**Goal:** Owner spec 2026-12-05: "There should be a center. Very next to the center should be labels per topic, and then just next to it should be the agents when they are working. All the previous tasks, they push outwards." Prototype https://claude.ai/artifact/QxHqwNP2EoWhqCXSYdEG6T confirmed 2026-12-06, with the report that on his board "all agents are stuck on one circle very far from center": the v0.99.9 ring grew with the number of agents (about 194 out with 38 live cards, topics at about 302). The ring is gone: topics sit right next to the hub, each topic's live cards fill the first rings of its own branch, history goes outward.
- [x] Owner spec 2026-12-05 / confirmation 2026-12-06: labels next to the hub, agents at their label, robust on a real board
- [x] Reproduced on a 24-topic, 543-card board with 38 live cards [agent: claude]
- [x] Inward geometry: topic circle 110 (up to 170 when live work needs room), wedges wide enough for each topic's agents in two rings, names spaced so they never touch [agent: claude]
- [x] Agent tags: drop " · working" when crowded and never draw one tag over another [agent: claude]
- [x] REQ-BOARD-080/081 rewritten, T264 rewritten with a big-board stress test, checks, release v0.99.11 [agent: claude]

### v0.99.12 — Tree: every agent on the inner circle, however busy the board
**Goal:** Owner report 2026-12-09: "when I have a lot of tasks and a lot of next planned tasks, the agent is still away ... it doesn't go immediately in the inner circle, and that's what we want." On a dense board (12 topics, 15 agents, 8 to 14 stale cards in progress and 20 to 35 planned cards per busy topic, agents' cards waiting on planned cards) v0.99.11 put agents 514 to 1008 out: their card waited for its blockers to be placed first, and stale cards in progress filled the first rings. Now the cards agents hold always take the first ring after their topic; placement inward no longer follows what waits on what.
- [x] Owner report 2026-12-09: agents not on the inner circle on a busy board
- [x] Reproduced on a dense board (T264 dense test fails on v0.99.11) [agent: claude]
- [x] Held cards first, on the first ring (two or three rings only when the topics would pass 170); wedges sized for them; blockers no longer hold any card back inward [agent: claude]
- [x] Fix: a first-ring card that waits on an unplaced card hung its line off the hub [agent: claude]
- [x] Dependency arrows faint at rest in this mode (a hover still draws them); the Show menu switch now reaches the renderer [agent: claude]
- [x] REQ-BOARD-080/081 amended, T264 dense-board test, checks, release v0.99.12 [agent: claude]

### v0.99.13 — Board: a pulse instead of rotations
**Goal:** Owner request 2026-12-09: "a pulsing visual instead of rotations in the PowerScroll agent boards". Two things turned: the comet circling a worked-on node in the tree, and the spinner on a working agent's checklist line in Lanes. Both now pulse; Cards already pulsed.
- [x] Owner request 2026-12-09: pulse instead of rotations on the Agent Board
- [x] Tree: the comet is replaced by a breathing ring with a halo that swells and fades, same 2.4 s period and 12 fps cap [agent: claude]
- [x] Lanes: the spinner is replaced by a breathing dot with a fading ring; still under reduced motion [agent: claude]
- [x] REQ-BOARD-055 rewritten, T252 asserts no running animation on the board rotates, checks, release v0.99.13 [agent: claude]

### v0.99.14 — Open the scroll you clicked, from any page
**Goal:** Owner bug 2026-12-10: in a big notebook, clicking a scroll in the sidebar while on another page (the Agent Board) opened its page on the first scroll, slowly, instead of on the clicked one. A board or plan page has no canvas: the camera moved in the store while the new canvas mounted at the origin, and the focus measured the window instead of the canvas.
- [x] Owner bug 2026-12-10: a scroll clicked from another page lands on that scroll
- [x] A focus asked for with no canvas on screen waits for the canvas to have a size, then runs for its page only [agent: claude]
- [x] A newly mounted stage starts at the stored camera, not the origin [agent: claude]
- [x] REQ-HIER-027, T267 (from a board: last and middle scroll), checks, release v0.99.14 [agent: claude]

## v0.100 — Plans you edit, linked to the board
> The plan page becomes the PowerPlan editor: type in place, kick a plan off to the Agent Board, and the plan follows the board.

### v0.100.0 — The plan page is the PowerPlan editor
**Goal:** Owner request 2026-12-10: the PowerPlan editor (his checklist-viewer spec, ink vibe) as the plan page, editing in place like PowerScroll's text editor, with plan, Agent Board and PowerSpawn linked.
- [x] Owner request 2026-12-10: edit plans in place on the plan page, kick them off to the Agent Board, plan follows the board
- [x] src/plan/planEdit.ts: powerplan's edit_rows ops applied line by line, editor JSON model, plan version [agent: claude-opus-5-5]
- [x] Vendored PowerPlan editor (powerplan/web editor.js + css) mounted in PlanView with a file-handle transport (write back, 409 retry, snapshot) [agent: claude-opus-5-5]
- [x] src/plan/planBoard.ts: kick-off to a board page (marker line, labels, checklist, assignee, waiting), links, board drift both ways [agent: claude-opus-5-5]
- [x] REQ-PLAN-010..016 (003/006/008 superseded), T254 rewritten, T268, checks, release v0.100.0

### Site — The storefront joins the Power tools family (no app release)
**Goal:** Owner request 2026-12-13: one coherent design across all six Power tools sites.
- [x] Owner request 2026-12-13: redesign and clean up every Power tools site so they read as one family
- [x] site/ rebuilt on the shared site/family/ system (family bar, theme switch, frames, family section) [agent: claude-opus-5-5]
- [x] REQ-SITE-001/002 superseded, REQ-SITE-007/008 added, T200 rewritten
- [x] Owner pick 2026-12-14: family Roadmap mark redrawn as the milestone tile (marks/roadmap.svg, power.js) [agent: claude]

### Deps — Dependabot backlog folded into one update (no app release)
**Goal:** Owner request 2026-12-16: fix the failing and stuck PRs. 14 Dependabot PRs sat open, one conflicting.
- [x] Bump dompurify 3.5.1, katex 0.18.10, vite 8.2.2 (pinned ~8.2: vite 8.4 builds a dist-template that fails to boot with "Invalid or unexpected token", caught by T39/T70/T87/T131/T184), lockfile refresh for js-yaml, postcss, brace-expansion, nanoid, source-map-js, and powernote-mcp (hono, @hono/node-server, zod, qs, fast-uri, body-parser) [agent: claude-opus-5-5]
- [x] dist-template rebuilt; no SRS impact (no behaviour change)
- [x] Rotation snap stored 44.999999999999986 instead of 45, failing T191 on main: round the committed angle to 1e-6 [agent: claude-opus-5-5]

### Site — PowerGit joins the family bar (no app release)
**Goal:** Owner request 2026-12-16: bring every repo and site up to date and coherent; PowerGit is the eighth Power tool.
- [x] Owner request 2026-12-16: every repo up to date, sites linked to one another, docs clean
- [x] site/family/: PowerGit (hue #1553c9, git mark, card), family diagram regenerated with eight tools, short names in the family bar so eight fit one row [agent: claude-opus-5-5]
- [x] REQ-SITE-007 and SRS_SITE purpose say eight tools; T200 counts eight

## v0.101 — Agent lanes stand up
> Lanes read top to bottom: one column per agent, like the board's own columns.

### v0.101.0 — Vertical agent lanes
**Goal:** Owner request 2026-12-17: "Can we try having lanes which are vertical instead on PowerScroll agent board and in PowerBoard? Will be more readable I think." Designed by Fable 5.2.
- [x] Owner request 2026-12-17: vertical lanes on the Agent Board and in PowerBoard
- [x] Lanes Columns layout: sticky agent header, Now card under it, finished cards stacked newest first, idle columns narrower, inactive fold as a slim rail; Columns | Rows switch (Columns default, kept in the browser) [agent: claude-fable-5-2]
- [x] REQ-BOARD-082, T269; T257–T259 pass in both orientations [agent: claude-opus-5-5]
- [x] Release v0.101.0 (2026-12-18, PR #76) [agent: claude-opus-5-5]

## v0.102 — Fewer round trips
> An agent that reads five cards or claims, moves and notes a card pays one call, not five.

### v0.102.0 — Batch board and block operations
**Goal:** Owner request 2026-12-18: "Can we evaluate all our Powertools and look for examples where we can batch operations in our bridges and MCPs? Like for power board or powerscroll boards get API. We need this implemented and rolled out."
- [x] Owner request 2026-12-18: batch operations in bridges and MCPs
- [x] `card_get` takes `cards` (up to 50), returns `{cards, missing}` (REQ-BOARD-090, T270) [agent: claude-opus-5-5]
- [x] `card_batch`: up to 50 card writes in one bridge command under one lease, all or nothing (REQ-BOARD-091, T270) [agent: claude-opus-5-5]
- [x] `get_block` takes `blockIds` (up to 50), returns `{blocks, missing, remaining}` within the response budget (REQ-AGENT-081, T271) [agent: claude-opus-5-5]
- [x] powerscroll-mcp 0.74.0 (tool schemas; same as PowerBoard v0.6.0) [agent: claude-opus-5-5]
- [x] Release v0.102.0 (2026-12-18, PR #81) [agent: claude-opus-5-5]

## v0.103 — Each agent's trail
> Lanes show what each agent got done, task by task.

### v0.103.0 — Agent trail in Lanes
**Goal:** Owner request 2026-12-18: "In agents board, I want a trail (vertical one) showing the tasks or sub tasks completed by agents. At the top, always the freshest and current task." Designed by Fable 5.2.
- [x] Owner request 2026-12-18: a vertical trail of finished tasks and sub-tasks per agent, current task on top
- [x] Columns: one line from the Now card down through finished cards (filled nodes) and ticked checklist items (rings), newest first, live segment in the lane colour, capped at 30 [agent: claude-fable-5-2]
- [x] REQ-BOARD-083, T270 [agent: claude-fable-5-2]
- [x] Owner question 2026-12-18 on lane widths, answer: idle lanes shrink to strips (click opens), busy columns 256–440 px, Shift + wheel scrolls sideways, bar says when more is to the right; REQ-BOARD-084, T271 [agent: claude-opus-5-5]
- [x] Release v0.103.0 (2026-12-18, PR #83) [agent: claude-opus-5-5]

### v0.103.1 — Lanes on a busy demo board
**Goal:** Owner request 2026-12-18: "The new vertical plus agent trail is very very good. We should have this highlighted on a real complex example and also shown for PowerScroll."
- [x] Demo Agent board rewritten as a busy day: nine agents (one waiting on you, five working, one quiet, one folded to a strip, one just finished) plus two inactive; every tick carries its item text so trails show sub-tasks (scripts/demo/board.mjs) [agent: claude-opus-5-5]
- [x] Pages build opens the Agent board in Lanes on a first visit, keeping a view the visitor chose [agent: claude-opus-5-5]
- [x] Fix: an open idle lane (just finished, or opened from its strip) was squeezed to about 110 px when columns overflowed; now 232 px (REQ-BOARD-084, T271) [agent: claude-opus-5-5]
- [x] REQ-FILE-035, T272 [agent: claude-opus-5-5]
- [x] Release v0.103.1 (2026-12-18, PR #86) [agent: claude-opus-5-5]

### Site — Richer hosted demo notebook (no app release)
**Goal:** The live app opens on a sample project worth exploring (owner feedback 2026-12-18: "the default data in the online PowerScroll is not good").
- [x] Product brief page: brief, scope and pricing tables, an editable SVG wireframe of the public status page, ink
- [x] Incident review page: impact and timeline tables, an SVG latency chart with the target line, root cause with a diff, an SVG state flow, follow-ups
- [x] Architecture redrawn as hand-laid SVG (system overview with regions, sequence with lifelines) instead of one-row Mermaid/PlantUML chains; code block added
- [x] Release plan: subtasks, `**Agent:** claude`, a Launch iteration, owner requests and reports
- [x] Standups undated (Monday, Wednesday, Friday) with ink ticks; Start here table lists every page
- [x] Generator: board and plan pages no longer carry a copy of the Start here blocks
- [x] REQ-FILE-026 extended, T203 checks the new pages, SVG frames, subtasks and empty board/plan nodes
- Agent board data and its Lanes default are owned by the vertical lanes work (scripts/demo/board.mjs), not this change

### Site — PowerFlow joins the Power tools family (no app release)
**Goal:** Owner request 2026-12-22: PowerFlow is the ninth Power tool, on every site and README.
- [x] site/family/: PowerFlow (hue #93329e, mark, card, band in the family diagram); hidden labels in the family bar no longer make phones scroll sideways [agent: claude-opus-5.6]
- [x] REQ-SITE-007 and SRS_SITE purpose say nine tools; T200 counts nine [agent: claude-opus-5.6]

### v0.103.2 — No web page joins as an agent
**Goal:** Two blockers from the 2026-12-31 readiness assessment, which the owner asked to fix and release: a web page that reached the bridge port could act as an agent, and the MCP bundle carried two libraries with known vulnerabilities. No change to the app itself.
- [x] The MCP server refuses other web pages, and no browser page can join as an agent (REQ-AGENT-082, powernote-mcp/test/origin.test.mjs) [agent: claude-opus-5-6]
- [x] cross-spawn, ws and other MCP dependencies updated: npm audit reports 0 vulnerabilities [agent: claude-opus-5-6]
- [x] powerscroll-mcp 0.74.1; release v0.103.2 (2026-12-31) so the bundle and MCP Registry entry move with it [agent: claude-opus-5-6]

### v0.104.0 — Agents draw live
**Goal:** Owner request 2026-12-31: agents draw live into diagrams and the canvas; what they draw fades in, and shapes queue and appear one by one. Tried first on a private canvas; owner: "The new look and feel off the diagram tool is very good. This is what we want."
- [x] Reveal queue: drawings are saved at once, only their look is held back and faded in step by step (`src/canvas/reveal.ts`) [agent: claude-opus-5-6]
- [x] `draw` bridge command and MCP tool: shapes, arrows, text and ink, on the canvas or into a diagram, continued across calls (`src/bridge/drawCommand.ts`) [agent: claude-opus-5-6]
- [x] `create_diagram_*` reveals a box with its words, then each arrow once both ends are there [agent: claude-opus-5-6]
- [x] A drawing behaves as one thing: listed by `read_page`, moved with the blocks above it, movable and deletable by id [agent: claude-opus-5-6]
- [x] REQ-AGENT-083..086, T273; powerscroll-mcp 0.75.0; the try-out panel stays out of the release (commit 14d363a on the thread's branch)
- [x] Release v0.104.0 (2026-12-31) [agent: claude-opus-5-6]

### v0.104.1 — Lines are drawn, not faded
**Goal:** Owner feedback 2026-12-31, after trying both styles: "Actually I preferred the second setting" (Trace lines).
- [x] Lines, arrows and ink run from start to end when an agent draws; shapes and text still fade in; same timing (REQ-AGENT-084, T273) [agent: claude-opus-5-6]
- [x] powerscroll-mcp 0.75.1: the `draw` description says so [agent: claude-opus-5-6]
- [x] Release v0.104.1 (2026-12-31) [agent: claude-opus-5-6]

### v0.105.0 — A small bottom toolbar on phones
**Goal:** Owner request 2026-12-31: the bottom toolbar on mobile very small, following good mobile practice; the left bar stays ("I quite like the left side bar").
- [x] Touch: the bar is drawn 36 px high (was 58) and its buttons keep 48 px targets; cut-off controls fade; bigger targets in the popovers (REQ-TOOL-012, T276) [agent: claude-opus-5-6]
- [x] The bar sits above the on-screen keyboard while typing (REQ-TOOL-013, T276) [agent: claude-opus-5-6]
- [x] Zoom control on phones is one small percentage chip, in the corner until a toolbar shows (REQ-TOOL-014, T276) [agent: claude-opus-5-6]
- [x] Release v0.105.0 (2026-12-31) [agent: claude-opus-5-6]

### v0.105.1 — Settings stays in view on short screens
**Goal:** Follow-up to v0.105.0: with a phone held sideways, the left bar was taller than the screen and its last tools and Settings were cut off.
- [x] The tools scroll inside the left bar; notes, library, search and Settings stay in place (REQ-TOOL-015, T277) [agent: claude-opus-5-6]
- [x] Release v0.105.1 (2026-12-31) [agent: claude-opus-5-6]

### v0.106.0 — New default look for shapes
**Goal:** Owner request 2026-12-31: "our default shapes are not very nice at all. Should rework the visuals a bit." He leaves the visual design to the agent. Three looks were tried in the running app (soft tints, solid colour, white cards); soft tints chosen.
- [x] Soft tint, thin outline, rounded corners, dark words; one palette for hand, agent and diagram shapes (`src/diagram/tokens.ts`) [agent: claude-opus-5-6]
- [x] Rounded triangles and diamonds, slim arrowheads, a gap before the target (`src/canvas/shapeLook.ts`) [agent: claude-opus-5-6]
- [x] No fill when a default shape is drawn over an image or around other shapes [agent: claude-opus-5-6]
- [x] Agent arrows meet triangles on their outline and run straight when shapes nearly line up [agent: claude-opus-5-6]
- [x] Diagram faults found on the way: displaced sockets, off-centre words, decision words outside the diamond, guard on the arrow, slanted cross-lane arrows [agent: claude-opus-5-6]
- [x] REQ-SHAPE-036..038, REQ-AGENT-087, REQ-DIAG-157, T278 [agent: claude-opus-5-6]
- [x] Release v0.106.0 (2026-12-31) [agent: claude-opus-5-6]

### v0.106.1 — A title that says what it does
**Goal:** Owner request 2026-12-31: the tool names drown in gaming results when people search. The name stays; every title now says what the tool does, and the family is called "Power Tools for AI agents".
- [x] "PowerScroll: a visual notebook you share with AI agents" on the site, in the README and as the MCP Registry title [agent: claude-opus-5-6]
- [x] "Power Tools for AI agents" in the family bar, section, footer and diagram (`site/family/`, same copy in all nine repos) [agent: claude-opus-5-6]
- [x] Release v0.106.1; no change to how the tool works [agent: claude-opus-5-6]

## Future (Backlog)
> Not yet planned — will be prioritized when earlier iterations are complete. Paid tier moved to `docs/VISION.md`.

- [x] MCP bundle on every release and an MCP Registry entry that points at it, without npm (`.github/workflows/mcp-registry.yml`, `mcpb/`; owner request 2026-12-29) [agent: claude-opus-5-6]
- **npm part of automated MCP distribution** (the Registry part is done, line above) — Add a GitHub Actions workflow for MCP-only and coordinated app+MCP releases. Use npm Trusted Publishing and MCP Registry GitHub OIDC (no long-lived tokens); validate exact, case-sensitive `io.github.CynaCons/powerscroll` identity and synchronized versions; publish the immutable npm version first, wait until it is publicly resolvable, then publish and verify the matching official MCP Registry entry. Support safe/idempotent reruns and `workflow_dispatch`. Keep the full Playwright campaign local rather than making it a publishing-job gate. The canonical manual and future automated order is documented in `docs/RELEASING.md`.
- **Plan page follow-ups** — Tree and Outline views behind a Rail | Tree | Outline switch; powerplan pushing changes over the bridge instead of file re-reads; ticking a task through powerplan (owner picked Rail only for now, 2026-11-26)
- **Editable Gantt (PowerPlanner)** — Today the embed is intentionally read-only (`pointerEvents: none` + read-only `GanttRenderer`). Future: double-click / edit mode to change tasks & dates, persist `node.data.doc` on save, optional deep-link into PowerPlanner for full editing
- **Collapsible Containers** — Canvas-in-canvas named frames (deferred from v0.2); flat shape/stroke groups land in v0.27.0 first
- **Template Gallery** — Pre-built page templates (meeting notes, project plan, etc.)
- **Advanced Diagram Tools** — Connectors, flowcharts, mind maps
- **Mobile App** — React Native or PWA for tablet/phone
- **Plugin System** — Community extensions
- **Database/Table Blocks** — Notion-style structured data on canvas

See `docs/VISION.md` for deferred post-MVP items (cloud sync, collaboration, paid tier) that depend on cloud deployment infrastructure.
- **PDF Export** — Export the current page as PDF (browser print API, or html2canvas + jsPDF), with A4 page guides driving the page breaks and all visible elements included (text, images, shapes, drawings). Moved from PLAN v0.14.0 on 2026-08-11, unstarted. Needs REQ-EXPORT ids and an SRS_EXPORT.md
- **Image Export (PNG/SVG)** — Export the current page as PNG via Konva `Stage.toDataURL`, with configurable resolution/scale; optional SVG export for vector quality. Moved from PLAN v0.14.1 on 2026-08-11, unstarted — no `toDataURL`/`toBlob` call exists anywhere in `src/`
- **Print Support** — Ctrl+P triggering browser print with print CSS that hides the nav rail, toolbar and hierarchy panel, and lays content out for A4. Moved from PLAN v0.14.2 on 2026-08-11, unstarted — no `@media print` block and no `window.print` call exist
- update_diagram bridge tool (redraw an existing diagram's source without the UI dialog) — scoped in v0.34.0, never built, implied by the field-feedback pattern (create-only diagrams); pairs with read_diagram from v0.54
- draw.io rendering rework: replace transpile-to-native-nodes as the default display with a bundled draw.io viewer render (offline, self-hosted viewer-static.min.js → SVG snapshot in the diagram frame); keep transpiler as optional "convert to editable nodes". Evaluation done 2026-08-21, direction awaiting user decision.
- Stencil-pack extension: vendor common drawio stencil XMLs (aws4, azure, cisco) so mxStencilRegistry can resolve library icons offline (v0.64 renders them as styled box + label, dynamicLoading=false). Also: math typesetting in drawio labels is disabled offline (DRAW_MATH_URL no-op) — could ship MathJax as an extension later.
- Recent notebooks: show the linked file name on each browser copy - autosave calls saveRecovery(workspace) without the handle name, so RecoveryEntry.fileName stays empty (REQ-FILE-033). Found in the v0.81.0 showcase, left out to keep the release equal to the tested build
- Top bar: while a stored link needs permission (hosted app), the path still reads 'Not linked to a file' next to 'Reconnect to <file>' - show the linked file name instead
- React warns "Maximum update depth exceeded" in the dev console when a script creates ~18 cards and claims, ticks and moves them in a burst on a board (Cards or Tree view; reproduced on main at v0.98.0, found while capturing the v0.99.0 showcase). Find the effect that loops
- Dependabot reports 40 alerts on main after the v0.81.0 push (1 critical, 18 high, 20 moderate, 1 low) - triage which ship in the single-file build vs dev-only, and merge the open bump PRs (2026-10-14)
- Reload shows an empty page while the top bar says saved
- Ctrl+V of outside text on the canvas creates a text block
- Cut leaves a double space; dragging a selection onto itself adds a blank line
