# PowerScroll Deployment Ledger

This file records externally observed deployment state. Update it after every
release or distribution change. It is a ledger, not a substitute for querying
the live services before a new release.

**Last verified:** 2027-01-01, after v0.106.1

## Current public state

| Surface | Deployed state | Verification |
|---|---|---|
| Source repository | `CynaCons/PowerScroll`; app release source is tag `v0.106.1` at `f888d80` | [Repository](https://github.com/CynaCons/PowerScroll) |
| Application release | `v0.106.1`, published 2027-01-01 (release.yml dispatch, tag created by Actions), non-draft, latest; app reports `0.106.1` | [GitHub release](https://github.com/CynaCons/PowerScroll/releases/tag/v0.106.1) |
| GitHub Pages | Public, HTTPS, workflow-deployed from `main` at `f888d80` (run 53115131950 succeeded 2027-01-01, v0.106.1; the demo is still PR #85's richer demo notebook with Product brief, Incident review, SVG diagrams and a plan with subtasks, on top of PR #86's busy Lanes board); live HTML not fetched (cloud proxy) | [Storefront](https://cynacons.github.io/PowerScroll/) · [App](https://cynacons.github.io/PowerScroll/app/) |
| npm | `powerscroll-mcp@0.67.1`; `latest` = `0.67.1`. **0.70.0 to 0.75.2 (0.75.0 adds `draw`; 0.74.1 refuses web pages; 0.74.0 adds batch forms: `card_get` `cards`, `card_batch`, `get_block` `blockIds`; 0.73.0 adds `assignee` to `card_create`; 0.71.0 adds the checklist tools: `card_checklist_update/_remove/_move/_set`, nested items) are committed but NOT published**: npm is not signed in on the release machine (`npm whoami` 401 on 2026-10-23; `npm view` still `0.67.1` on 2026-10-28). Local checkouts (`node powernote-mcp/server.js`) have them | [npm package](https://www.npmjs.com/package/powerscroll-mcp) |
| Official MCP Registry | `io.github.CynaCons/powerscroll@0.75.2`, latest, titled "PowerScroll: a visual notebook you share with AI agents", published 2027-01-01 (by the v0.106.1 release run 53115155740). It points at `powerscroll.mcpb` on release `v0.106.1` | [Registry search](https://registry.modelcontextprotocol.io/?q=powerscroll) |

The surfaces diverge on purpose at this snapshot: the app ships the board UI
and its bridge commands, but agents only get the board tools once
`powerscroll-mcp@0.70.0` is on npm. Until then `npx -y powerscroll-mcp`
resolves 0.67.1; a local checkout (`node powernote-mcp/server.js`) already has
them, and the release carries the 0.70.0 tarball as an asset.

## GitHub release assets

The `v0.106.1` release contains (digests reported by the GitHub API; the HTML
digest equals the committed and locally tested `dist-template/index.html`):

| Asset | Size | SHA-256 | Meaning |
|---|---:|---|---|
| `PowerScroll.html` | 3,255,422 bytes | `7a699399be146a7b49d1badec7f576f0021e52209baf47f3008c8c9ab5542aae` | Primary self-contained notebook application |
| `PowerNote.html` | 3,255,422 bytes | `7a699399be146a7b49d1badec7f576f0021e52209baf47f3008c8c9ab5542aae` | Byte-identical compatibility alias for legacy updates |
| `powerscroll-mcp.tgz` | 38,102 bytes | `59a3729f927438d383aa5ec6790f14c4a7a98f87e8a2f2028d83a6c13a6cca26` | MCP package snapshot, version `0.75.2`; not on npm yet (npm serves `0.67.1`) |
| `powerscroll.mcpb` | 4,056,649 bytes | `47c80f1c95e417bfbd7ec299eca8ffaebf13a0c955d1bd2dd2b94e3f83b4e3c4` | MCP bundle, version `0.75.2`. The MCP Registry entry points at this file. Never replace it: the entry holds its hash |

## Verified for v0.106.1

- Owner request 2026-12-31: the tool names drown in gaming results, so titles now
  say what each tool does (REQ-SITE-007, T200). PR #107 merged at `f888d80`;
  release.yml dispatch run 53115155740. The app is v0.106.0 with a new version
  number; MCP server 0.75.2 differs only in its version and description.
- Typecheck, MCP tests 20/20, T200 and T187 (7/7), smoke run of the built file;
  CI passed. The full Playwright campaign was not run locally.

## Verified for v0.106.0

- Owner request 2026-12-31 ("our default shapes are not very nice at all"): a
  new default look for shapes drawn by hand, by agents and in generated
  diagrams (REQ-SHAPE-036..038, REQ-AGENT-087, REQ-DIAG-157, T278). PR #103
  merged at `a58d9d0`; release.yml dispatch run 52968373543. MCP server
  unchanged at 0.75.1.
- Release HTML digest equals the committed `dist-template/index.html`.
- Full campaign 1,124/1,124 before merging v0.105.1 into the branch; after it
  shape, toolbar, settings and live drawing specs 105/105, typecheck and a
  smoke run of the built file. CI passed.
- Showcase: https://claude.ai/artifact/XcUHK39K86iH1NF9r6QoRV

## Verified for v0.105.1

- Follow-up to v0.105.0: on a screen shorter than the left bar the tools scroll
  and Settings stays in view (REQ-TOOL-015, T277). PR #104 merged at `ad8fdab`;
  release.yml dispatch run 52967002187. MCP server unchanged at 0.75.1.
- Release HTML digest equals the committed `dist-template/index.html`.
- Full campaign 1,122/1,122; CI passed.

## Verified for v0.105.0

- Owner request 2026-12-31: a smaller bottom toolbar on phones, following good
  mobile practice; the left bar stays (REQ-TOOL-012..014, T276). PR #101 merged
  at `0dbcc73`; release.yml dispatch run 52965069738. MCP server unchanged at
  0.75.1.
- Release HTML digest equals the committed `dist-template/index.html`.
- Full campaign 1,119/1,119 before merging v0.104.1 into the branch; after it
  agent, toolbar and canvas specs 276/276, typecheck and a smoke run of the
  built file. CI passed. The on-screen keyboard was simulated, not tried on a
  phone.
- Showcase: https://claude.ai/artifact/EfW8aZRjfeYFFPTsB3H68m

## Verified for v0.104.1

- Owner feedback 2026-12-31 ("Actually I preferred the second setting"): when
  an agent draws, lines, arrows and ink run from start to end instead of fading
  (REQ-AGENT-084, T273). PR #99 merged at `ba6a992`; release.yml dispatch run
  52964025306, whose MCP Registry job published 0.75.1.
- Release HTML digest equals the committed `dist-template/index.html`; the
  Registry entry holds the digest of the released `powerscroll.mcpb`.
- Full campaign 1,114/1,114, MCP tests 20/20; CI passed.

## Verified for v0.104.0

- Owner request 2026-12-31: agents draw live into diagrams and the canvas,
  shape by shape; approved on a private canvas first. New `draw` command and
  tool, and `create_diagram_*` builds up in order (REQ-AGENT-083..086, T273).
  PR #96 merged at `7de0add`; release.yml dispatch run 52957532326, whose MCP
  Registry job published 0.75.0.
- Release HTML digest equals the committed `dist-template/index.html`; the
  Registry entry holds the digest of the released `powerscroll.mcpb`.
- Full campaign 1,113/1,113 before merging v0.103.2 into the branch; the built
  template was unchanged by that merge. After it: agent tests 135/135, MCP
  tests 20/20, bridge test, typecheck and lint passed. CI passed.
- Showcase: https://claude.ai/artifact/1dCC83hxUoaGKiv1NAmFgC

## Verified for v0.103.2

- Owner request 2026-12-31 ("Fix and release all four", from the readiness
  assessment): the MCP server refuses web pages, and no browser page can join
  as an agent (REQ-AGENT-082). cross-spawn 7.1.2 and ws 8.23.4 in the bundle;
  npm audit reports 0. PR #95 merged at `f8a53a1`; release.yml dispatch run
  52956909146. The app changes only its version number.
- From the published bytes: HTML digest equals `dist-template/index.html` and
  opens without page errors; the downloaded bundle answered a foreign origin
  with 401, closed a `null` origin that said peer-hello (1008) and let an agent
  process in.
- Full campaign 1,105 passed, 2 failed: T120 "total garbage" (4/4 on re-run)
  and T198 shape labels (5/6 on re-run; flaky since before v0.102.0). CI passed.

## Site update after v0.103.1 (no app release)

- Owner feedback 2026-12-18: the live app's default data was weak. PR #85
  merged at `47a0355`: Product brief and Incident review pages, Architecture
  redrawn as hand-laid SVG, Release plan with subtasks and an agent, undated
  standups with ink, board and plan pages no longer carrying a copy of the
  Start here blocks; storefront canvas.webp and plan-page.webp recaptured.
  REQ-FILE-026 (T203). Full campaign 1,105/1,106 (Markdown paste test in
  234-audit-fixes flaked, 15/15 on re-run). Pages run 50225998809 and CI
  succeeded. Showcase: https://claude.ai/artifact/WsmyLmohZqRmzoGgKKqJYL

## Verified for v0.103.1

- Owner request 2026-12-18: show the vertical lanes and trail on a real,
  complex example. The demo Agent board is a busy day (nine agents, two
  inactive, trails of ticked sub-tasks) and the Pages build opens it in Lanes
  on a first visit; an open idle lane keeps 232 px instead of being squeezed.
  PR #86 merged at `d3ec686`; REQ-FILE-035 (T272), REQ-BOARD-084 (T271).
  Full campaign 1,107/1,107 passed. Release HTML digest equals the committed
  `dist-template/index.html`. MCP tarball unchanged (0.74.0). PowerBoard
  v0.7.1 uses the same board. Showcase:
  https://claude.ai/artifact/WdCTxG4mEKDUuCRWYtnKz4

## Verified for v0.103.0

- Owner requests 2026-12-18: a vertical trail per agent in Lanes (finished
  cards and ticked checklist items, newest first, under the card in hand;
  design by Fable 5.2) and lane width (idle agents shrink to strips, busy
  columns 256-440 px, Shift + wheel scrolls sideways). PR #83 merged at
  `eab967d`; REQ-BOARD-083/084, T270/T271. Full campaign 1,105 passed,
  1 failed (T234 Markdown paste; passed alone 15/15). Release HTML digest
  equals the committed `dist-template/index.html`. MCP tarball unchanged
  (0.74.0). Showcase: https://claude.ai/artifact/WdCTxG4mEKDUuCRWYtnKz4

## Verified for v0.102.0

- Owner request 2026-12-18: batch operations in bridges and MCPs. `card_get`
  takes `cards`, new `card_batch` (all or nothing, one bridge command), and
  `get_block` takes `blockIds`. PR #81 merged at `a420ac1`; REQ-BOARD-090/091,
  REQ-AGENT-081, T270, T271. Full campaign 1,103 passed, 1 failed (T198 shape
  labels; flaky on origin/main too, 1 of 3 passes there). Release assets' HTML
  digest equals the committed `dist-template/index.html`. Showcase:
  https://claude.ai/artifact/7F2jpwDdDLXE6qc2z1nvvX
- npm and the MCP Registry are unchanged (0.74.0 not published; owner step).

## Verified for v0.101.0

- Owner request 2026-12-17: agent Lanes as columns, one per agent (Columns |
  Rows switch, Columns default), designed by Fable 5.2. PR #76 merged at
  `18a0811`; REQ-BOARD-082, T269. Full campaign 1,100 passed, 1 failed (T198
  shape labels, timeout under load; passed alone on re-run). Release assets'
  HTML digest equals the committed `dist-template/index.html`. Showcase:
  https://claude.ai/artifact/WdCTxG4mEKDUuCRWYtnKz4
- npm and the MCP Registry are unchanged (no MCP change).

## Verified for v0.100.0

- Owner request 2026-12-10: the plan page edits the linked plan file in
  place with the PowerPlan ink editor (vendored from powerplan 0.14.0), and
  Kick off puts an iteration's tasks on an Agent Board; cards moved to Done
  tick their task while the page is open (REQ-PLAN-010..016, T254, T268).
  App-only; MCP unchanged.
- PR #61 merged (`20ee4fc`), then PR #62 committed the rebuilt
  `dist-template/` (`dda875c`); `Build & Release` dispatched with tag
  `v0.100.0` (run 48491027589), Pages 48491015415 and CI 48491015316
  succeeded. Release non-draft and latest; both HTML assets 3,214,424 bytes,
  sha256 `cfb9e6ed...d3a8fba`, equal to the committed
  `dist-template/index.html`. MCP tarball unchanged. Live HTML not fetched
  (proxy refuses github.io).
- Cloud campaign: the first run stopped at the 10-minute command limit at
  955/1100 with 3 failures: T191:120 and T200:76 (fail on `main` in this
  container too, again on rerun) and T177:89 (passed on rerun). The rest
  (tests/text, tests/toolbar) re-run: 236 passed. powernote-mcp 14/14,
  bridge passed. PR CI green.
- Showcase: https://claude.ai/artifact/7cud1nMeA4dnZPdVnEyF2L

## Verified for v0.99.14

- Owner bug 2026-12-10: in a big notebook, a scroll clicked in the sidebar
  from another page (the Agent Board) opened its page on the first scroll.
  A board page has no canvas, so the new stage mounted at the origin while
  the camera moved in the store. The focus now waits for the canvas to have
  a size, and a mounting stage takes the stored camera (REQ-HIER-027, T267).
  App-only; MCP unchanged.
- PR #57 merged (`eaf2085`), then PR #58 committed the rebuilt
  `dist-template/` (`cd9146d`); `Build & Release` dispatched with tag
  `v0.99.14` (run 48476060531), Pages 48476056041 and CI 48476056052
  succeeded. Release non-draft and latest; both HTML assets 3,146,641 bytes,
  sha256 `95ce50fa...84ad4de6`, equal to the committed
  `dist-template/index.html`. MCP tarball unchanged. Live HTML not fetched
  (proxy refuses github.io).
- Cloud campaign: 1093 passed, 2 failed: T191:120 and T200:76 (storefront
  image widths) both fail on a `main` checkout in this container too. One
  earlier run was void (its dev server was killed mid-run). PR CI green.
- Showcase: https://claude.ai/artifact/CFUD9ZJjJbL5R58VtK9pFT

## Verified for v0.99.13

- Owner request 2026-12-09: a pulse instead of rotations on the Agent Board.
  The tree comet around a worked-on task became a breathing ring with a halo
  that swells and fades; the Lanes spinner became a breathing dot with a
  fading ring (REQ-BOARD-055 rewritten, T252). App-only; MCP unchanged.
- PR #54 merged (`c6bdc2e`) after the owner's tap; `Build & Release`
  dispatched with tag `v0.99.13` (run 48454829352), Pages 48454822062 and CI
  48454822006 succeeded. Release non-draft and latest; both HTML assets
  3,146,233 bytes, sha256 `6ed3601f...3a10db76`, equal to the committed
  `dist-template/index.html`. MCP tarball unchanged. Live HTML not fetched
  (proxy refuses github.io).
- Cloud campaign: 1090 passed, 2 failed: T234:133 passed on rerun (load
  flake, three dev servers sharing the CPU), T191:120 fails on `main` too.
  PR CI green.
- Showcase: https://claude.ai/artifact/AWn6gEeYNHhY6L9Qk3ssM6

## Verified for v0.99.12

- Owner report 2026-12-09: on a busy board agents were still far from the
  hub with "Agents at the centre" on. Cards connected agents hold now always
  take the first ring after their topic; inward placement ignores
  dependencies (arrows faint at rest) (REQ-BOARD-080/081 amended, T264 dense
  test). App-only; MCP unchanged.
- PR #53 merged by the owner (`c1f0523`); `Build & Release` dispatched with
  tag `v0.99.12` (run 48454460615), Pages 48454450564 and CI 48454450141
  succeeded. Release non-draft; both HTML assets 3,145,862 bytes, sha256
  `b400644a...2198bbfc01be`, equal to the committed `dist-template/index.html`.
  MCP tarball unchanged. Live HTML not fetched (proxy refuses github.io).
- Cloud campaign: 1090 passed, 1 failed (T191:120, fails on `main` too). PR
  CI green.
- Showcase: https://claude.ai/artifact/F3vEo1GieC41iycXqfR9FA

## Verified for v0.99.11

- Owner spec 2026-12-05, confirmed 2026-12-06, and report that on his board
  "all agents are stuck on one circle very far from center": the inward tree
  drops the v0.99.9 agent ring; topics sit next to the hub (110, up to 170),
  each topic's live cards come first on its own branch, crowded agent tags
  shorten or are left out (REQ-BOARD-080/081 rewritten, T264 with a big-board
  test). App-only; MCP unchanged.
- Merged as PR #51 (`d2926e2`); `Build & Release` dispatched with tag
  `v0.99.11` (run 47602837710), Pages 47602838527 and CI 47602838432
  succeeded. Release non-draft and latest; both HTML assets 3,145,399 bytes,
  sha256 `a963101a...0fe8142c6ca8`, equal to the committed
  `dist-template/index.html` (downloaded asset re-hashed). MCP tarball
  unchanged. Live HTML not fetched (proxy refuses github.io).
- Cloud campaign: 1088 passed, 2 failed: T198 passed on rerun (load flake),
  T191:120 fails on `main` too. PR CI green.
- Showcase: https://claude.ai/artifact/V4Loj7Eu3nZeZrCJHdC3fy

## Verified for v0.99.10

- Owner report 2026-12-05: the hosted demo's default examples were poor. The
  Pages demo is now the "Pulse" sample project (board, plan, diagrams,
  standups, whiteboard; REQ-FILE-026 rewritten, T203), the storefront gained an
  agent board section (REQ-SITE-006, T200). App fixes: `append_block` blocks
  take their scroll's width (REQ-SCROLL-046, T266); saves keep `$$` and
  `</script>` intact (REQ-FILE-034, T265). MCP unchanged.
- Merged as PR #49 (`f2192b6`); `Build & Release` dispatched with tag
  `v0.99.10` (run 47486983325), Pages 47486974508 and CI 47486974495
  succeeded. Release non-draft and latest; both HTML assets 3,144,961 bytes,
  sha256 `bbacd2c5...0b0a4f581`, equal to the committed `dist-template/index.html`.
  MCP tarball `dead4fb2...bc221fe45` (0.73.0). Live HTML not fetched (proxy
  refuses github.io).
- Cloud campaign: 1086 passed, 3 failed: T198 and T234 passed on rerun (load
  flakes), T191:120 fails on `main` too. PR CI green.
- Showcase: https://claude.ai/artifact/NEZZTwh4V5fCNiKBHuzXLG

## Verified for v0.99.9

- Owner reports 2026-12-05: agents still on the outer circles, and labels
  much closer to the centre. Any card a connected agent holds now joins the
  agent ring; topics sit 108 beyond the ring instead of 218 from the hub
  (REQ-BOARD-080 amended, REQ-BOARD-081, T264). App-only; MCP unchanged.
- Merged as PR #47 (`03fbff7`); `Build & Release` dispatched with tag `v0.99.9`
  (run 47470284565), Pages 47470285701 and CI 47470285715 succeeded. Release
  non-draft and latest; both HTML assets 3,145,019 bytes, sha256
  `ea361775...dadc9f58`, equal to the committed `dist-template/index.html`.
  MCP tarball `dead4fb2...bc221fe45` (0.73.0).
- Cloud campaign: 1085 passed, 1 failed: T191:120 (fails on `main` in the
  cloud too). PR CI green.
- Showcase: https://claude.ai/artifact/3cCzavUKp8wTs8cAnoPSXN

## Verified for v0.99.8

- Owner report 2026-12-05 on v0.99.7: the agents themselves should operate at
  the centre, "like sperms around an ovule/egg"; owner picked mockup A. The
  switch, now "Agents at the centre", puts cards in progress and waiting on a
  ring around the hub, tethered to their topics (REQ-BOARD-080 amended, T264).
  App-only; MCP unchanged.
- Merged as PR #45 (`dc3b539`); `Build & Release` dispatched with tag `v0.99.8`
  (run 47467784543), Pages 47467773474 and CI 47467773483 succeeded. Release
  non-draft and latest; both HTML assets 3,144,805 bytes, sha256
  `8969fd5e...eeeac76f`, equal to the committed `dist-template/index.html`.
  MCP tarball `dead4fb2...bc221fe45` (0.73.0).
- Cloud campaign: 1084 passed, 1 failed: T191:120 (fails on `main` in the
  cloud too). PR CI green.
- Showcase: https://claude.ai/artifact/Hy1A9F1ar3JEgG3vUhamkQ

## Verified for v0.99.7

- Owner request 2026-12-04: a tree mode where newest work sits near the
  centre and older work is pushed outward; owner picked mockup C. Show menu
  switch "Newest work near the centre" (REQ-BOARD-080, T264). App-only; MCP
  unchanged.
- Merged as PR #43 (`dbc3c71`); `Build & Release` dispatched with tag `v0.99.7`
  (run 47434327472), Pages 47434320645 and CI 47434320675 succeeded. Release
  non-draft and latest; both HTML assets 3,144,256 bytes, sha256
  `b1063967...dd3971723`, equal to the committed `dist-template/index.html`.
  MCP tarball `dead4fb2...bc221fe45` (0.73.0).
- Cloud campaign: 1083 passed, 2 failed: T191:120 (fails on `main` in the
  cloud too) and T234:133 (passed on rerun). PR CI green.
- Showcase: https://claude.ai/artifact/LjhHA1WLdXETb6kPaSSM9G

## Verified for v0.99.6

- Owner report 2026-12-04: in a note, nested bullets outdented with Shift+Tab
  could not be indented back; the rows below were adopted by the outdented
  lines and dragged deeper by each Tab. Tab / Shift+Tab are now line-based
  (REQ-TEXT-077, T262). App-only; MCP unchanged.
- Merged as PR #41 (`47a17e2`); `Build & Release` dispatched with tag `v0.99.6`
  (run 47275023146), Pages 47275014237 and CI 47275014234 succeeded. Release
  non-draft and latest; both HTML assets 3,143,737 bytes, sha256
  `f7c71686...693456c2`, equal to the committed `dist-template/index.html`.
  MCP tarball `dead4fb2...bc221fe45` (0.73.0).
- Cloud campaign (before rebasing on v0.99.5): 1079 passed, 3 failed: T191:120
  and T200:76 (fail on `main` in the cloud too) and T120:197 (passed on
  rerun). After the rebase, list/indent tests and T263: 31 passed.
- Showcase: https://claude.ai/artifact/GJcBfsU6DJsZhN8DQ3CPCg

## Verified for v0.99.5

- Owner report 2026-12-04: the board's top controls were clumsy and on a big
  board the Tree never showed every task (a saved Recent mode faded most of
  them). The time window is one "All time / Last 24 h" menu, Needs me is its
  own toggle, and "Show all N" beside the count turns every filter off
  (REQ-BOARD-079, T263). App-only; MCP unchanged.
- Merged as PR #39 (`ba226d0`); `Build & Release` dispatched with tag `v0.99.5`
  (run 47274347971), Pages 47274337759 and CI 47274337766 succeeded. Release
  non-draft and latest; both HTML assets 3,141,443 bytes, sha256
  `aa5b5a02...c62afc186`, equal to the committed `dist-template/index.html`.
  MCP tarball `dead4fb2...bc221fe45` (0.73.0).
- Cloud campaign: 1075 passed, 2 failed (T191:120, T200:76), the same two that
  fail on `main` in the cloud container.

## Verified for v0.99.4

- Owner request 2026-12-04, asked for by his agents: a card an agent creates
  in doing, waiting or done is assigned to that agent; todo cards stay
  unassigned; an explicit `assignee` wins (REQ-BOARD-078, T261). The default
  runs in the app; the `assignee` argument needs powerscroll-mcp 0.73.0
  (committed, in the release tarball, not on npm).
- Merged as PR #37 (`02feec8`); `Build & Release` dispatched with tag `v0.99.4`
  (run 47267263115), Pages 47267244297 and CI 47267244320 succeeded. Release
  non-draft and latest; both HTML assets 3,141,489 bytes, sha256
  `bbee5f79...fc54e43b6`, equal to the committed `dist-template/index.html`.
  MCP tarball `dead4fb2...bc221fe45` (0.73.0).
- Local campaign: 1073 passed, 2 failed (T191:120 rotation snap, T200:76
  storefront screenshot width); both fail the same way on `main` 8782fd3 in
  the cloud container.

## Verified for v0.99.3

- Owner report 2026-12-04: on a big screen the Agent Board did not fill the
  width. The 1510 px cap on the board header, agents strip, archived bar and
  content grid is gone, so Cards, Tree and Lanes use the full width
  (REQ-BOARD-077, T260). App-only; MCP unchanged.
- Merged as PR #35 (`3796875`); `Build & Release` dispatched with tag `v0.99.3`
  (run 47235313002), Pages 47235301521 and CI 47235301497 succeeded. Release
  non-draft and latest; both HTML assets 3,141,296 bytes, sha256
  `6a92edd0...612b6f4`, equal to the committed `dist-template/index.html`. MCP
  tarball `af4d3c3d...5651a2e` unchanged.

## Verified for v0.99.2

- Owner request 2026-12-03: active lanes rise to the top in Lanes (waiting on
  the owner, working, quiet, no card; stable within each), gliding to their
  place, behind an "Active lanes first" switch kept per browser
  (REQ-BOARD-076, T259). App-only; MCP unchanged.
- Merged as PR #33 (`617c57b`); `Build & Release` dispatched with tag `v0.99.2`
  (run 47036857480), Pages 47036840586 and CI 47036840679 succeeded. Release
  non-draft and latest; both HTML assets 3,141,381 bytes, sha256
  `33bbbc0e...fc22459`, equal to the committed `dist-template/index.html` and
  to the downloaded assets. MCP tarball `af4d3c3d...5651a2e` unchanged.

## Verified for v0.99.1

- Owner report 2026-12-01: too many old agents in Lanes. Lanes only for agents
  connected, active in the Recent window (24 h while Recent is off) or waiting
  on the owner; the rest fold into "N inactive agents". Needs me, Recent and
  labels narrow the lanes (REQ-BOARD-075, T258). App-only; MCP unchanged.
- Merged as PR #31 (`2f1e9e7`); `Build & Release` dispatched with tag `v0.99.1`
  (run 46700716424), Pages 46700719906 and CI 46700719840 succeeded. Release
  non-draft and latest; both HTML assets 3,138,947 bytes, sha256
  `f06950fc...c0c210e`, equal to the committed `dist-template/index.html`. MCP
  tarball `af4d3c3d...5651a2e` unchanged.

## Verified for v0.99.0

- Owner pick 2026-12-01 (prototype C, "Now cards"): Lanes view beside Cards
  and Tree, one lane per agent with its own colour, the held card on the right,
  finished cards as fading chips on the left (REQ-BOARD-074, T257). App-only;
  MCP `server.js` unchanged.
- Merged as PR #29 (`d30f700`); `Build & Release` dispatched with tag `v0.99.0`
  (run 46693680305), Pages 46693666886 and CI 46693666724 succeeded. Release
  non-draft and latest; both HTML assets 3,136,385 bytes, sha256
  `8fb8ffea...a668eb`, equal to the committed `dist-template/index.html`. MCP
  tarball `af4d3c3d...5651a2e` unchanged.

## Verified for v0.98.0

- Owner request 2026-11-28: a board mode showing only recently modified cards.
  Recent filter beside All and Needs me, window menu (1 h, 24 h default, 7 days,
  since my last visit), change line on cards, tree fades unchanged cards
  (REQ-BOARD-073, T256). App-only; MCP `server.js` unchanged.
- Merged as PR #27 (`5bdee1c`); `Build & Release` dispatched with tag `v0.98.0`
  (run 46113193632), Pages 46113191335 succeeded. Release non-draft; both HTML
  assets 3,123,655 bytes, sha256 `6c48b257...3753f5398`, equal to the committed
  `dist-template/index.html`. MCP tarball `af4d3c3d...5651a2e` unchanged.
- Pre-merge evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; PR CI green. Full campaign 1,067/1,068 in 10.4 min: T191
  (rotation snap) fails on main in this container too. Board folder 91/91 after
  the last card-face change. Capture run: 0 console errors.
- Showcase: https://claude.ai/artifact/BvpyvduzGrAXpdSifGwG8L

## Verified for v0.97.1

- Owner report 2026-11-26: the mockups showed board visuals 0.97.0 lacked. Tree
  Show menu (four switches), agent trail, "· working" tags, "now" word
  (REQ-BOARD-072, T255). App-only; MCP `server.js` unchanged.
- Merged as PR #25 (`708aea7`). `Build & Release` 45908056084 and Pages
  45908055076 succeeded; release non-draft and the API's latest. Both HTML
  assets 3,117,647 bytes, sha256 `95f26bcb...e84d5be3`, equal to the committed
  `dist-template/index.html`. MCP tarball `af4d3c3d...5651a2e` unchanged.
- Pre-merge evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; PR CI green. Full campaign 1,063/1,066 in 8.9 min: T191
  and T203 as for v0.97.0 (environment), T198 (shape labels) passed alone.

## Verified for v0.97.0

- Owner request 2026-11-26: plan pages, a linked PLAN.md drawn as the iteration
  rail (docs/SRS_PLAN.md, REQ-PLAN-001..009, T254). App-only; MCP `server.js`
  unchanged. Merged as PR #23 (`335976a`); `Build & Release` dispatched with tag
  `v0.97.0` (run 45896422572), Pages 45896418938 (succeeded), CI 45896418946.
- Both HTML assets 3,113,280 bytes, sha256 `64f7c866...5ad694e`, equal to the
  committed `dist-template/index.html`. Release non-draft and the API's latest;
  MCP tarball `af4d3c3d...5651a2e` unchanged. CI 45896418946 succeeded.
- Pre-merge evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; PR CI green. Full campaign 1,062/1,064 in 9.7 min: T191
  (rotation snap) also fails on main in this container; T203 failed only in the
  release worktree, where a linked node_modules put the KaTeX fonts outside
  Vite's allowed root (six 403s). Both reproduced alone. Capture run: 0 console
  errors on tree and plan pages.

## Verified for v0.96.1

- Owner requests 2026-11-26: a task keeps moving while its agent works (comet,
  10 min working window, REQ-BOARD-068) and tree polish (REQ-BOARD-069..071,
  T252, T253). v0.96.0 and v0.96.1 shipped together as v0.96.1. App-only.
- Merged as PR #22 (`089d81f`). Release published 2026-11-26 20:57Z, non-draft;
  both HTML assets 3,095,266 bytes, sha256 `c7348b91...7fe9741a`; MCP tarball
  `af4d3c3d...5651a2e` (unchanged). Pages run 45894702255 succeeded.
- Pre-merge evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge passed. Full campaign 1,056/1,058 in 10.5 min: T191 (also fails on
  main here) and T234 (passed alone).

## Verified for v0.95.1

- Owner reports 2026-11-19: agent page writes moved the owner off the open
  scroll and lost the typed draft (REQ-AGENT-011 reworded, REQ-AGENT-080, T250);
  tree dependency arrows crossed other nodes (REQ-BOARD-067, T251). App-only
  change; MCP `server.js` unchanged.
- Tag `v0.95.1` pushed at release commit `d0b60fb` (fix commit `16c1f46`).
  `Build & Release` 44567969897, `Deploy GitHub Pages` 44567964989 and CI
  44567965182 succeeded; release non-draft and the API's latest. Both HTML
  assets 3,093,556 bytes, sha256 `3feef003...5150cc07e`, equal to the committed
  `dist-template/index.html`. The live app HTML contains `0.95.1`.
- Pre-tag evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13.
  Clean full campaign 1,051/1,052 in 9.8 min; the failure was T238 (search
  keystroke 104.8 ms against a 100 ms limit), which passed alone. An earlier run
  under build load had 8 failures that all passed on rerun. Built template
  opened headless: canvas and bridge loaded, `0.95.1`, 0 console errors.
- npm still serves `powerscroll-mcp@0.67.1`; `0.72.0` awaits the owner's publish.

## Verified for v0.95.0

- Owner request 2026-11-16: cards can wait on other cards (REQ-BOARD-061..066),
  and the board tree no longer folds cards into "+N" nodes (REQ-BOARD-048 and
  057 reworded). App and MCP `server.js` changed (dependency arguments on
  card_create / card_update, NOT_READY refusals, newly_ready, waits_on/ready).
- Tag `v0.95.0` pushed at release commit `402ceed` (feature commit `e7d86a9`).
  `Build & Release`, `Deploy GitHub Pages` and CI succeeded; release non-draft
  and the API's latest. Both HTML assets 3,091,761 bytes, sha256
  `4f6d00d9...3fbb98f2`, equal to the committed `dist-template/index.html`.
  The live app HTML contains `0.95.0`.
- MCP: the tarball digest changed (`641ea6ed...`) but `powernote-mcp/package.json`
  still says `0.71.0`, the same version as the earlier tarball. npm still serves
  `powerscroll-mcp@0.67.1`. A version bump and npm / Registry publication are
  open.
- Pre-tag evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; dev app smoke test 0 console errors. Full campaign
  1,045/1,045 before the last two fixes (hover lines drawn as wedges, clipped
  dependency rows); after them `tests/board` + `tests/agent` 200/200. The
  full campaign was not repeated. The built single-file template was not
  opened by hand.

## Verified for v0.94.2

- App-only patch (owner, 2026-11-14: tree zoom steps too coarse): one wheel
  notch zooms the board tree by 5%, a single wheel event is capped at about
  6%, and the + and - keys step by 10% (REQ-BOARD-060). No MCP change.
- Tag `v0.94.2` pushed at release commit `cb48fea`. `Build & Release` run
  `43635969779` succeeded; release non-draft and reported as latest by the
  GitHub API. `PowerScroll.html` and `PowerNote.html` both 3,076,348 bytes,
  sha256 `8bf17171...7f8cb9ce`, equal to the committed
  `dist-template/index.html`; MCP tarball digest unchanged (`1f04ed04...`).
- Pages run `43635968255` deployed `main` at `cb48fea`; the live app HTML
  contains `0.94.2`. CI run `43635968234` succeeded.
- Pre-tag evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; dev app smoke test 0 console errors; full campaign
  1,027 passed / 1 failed of 1,028: T238's 100 ms keystroke budget measured
  119 ms once under campaign load and passed 8/8 alone. The built
  single-file template was not opened by hand.

## Verified for v0.94.1

- App-only release (owner, 2026-11-14): the board tree shows where connected
  agents are working (REQ-BOARD-054..059), and text blocks are drawn as bars
  below 20% zoom (REQ-CANVAS-051). No MCP change: npm and the MCP Registry
  were not touched.
- Tag `v0.94.1` pushed at release commit `39fc181`. `Build & Release` run
  `43629764037` succeeded; release non-draft and reported as latest by the
  GitHub API. `PowerScroll.html` and `PowerNote.html` both 3,076,219 bytes,
  sha256 `3a7a9b9e...2376efa6`, equal to the committed
  `dist-template/index.html`; MCP tarball digest unchanged (`1f04ed04...`).
  The tag-pinned template URL answers 200.
- Pages run `43629761165` deployed `main` at `39fc181`; the live app HTML contains
  `0.94.1`. A Dependabot update run for minimatch failed again; unrelated.
- Pre-tag evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; dev app smoke test 0 console errors; full campaign
  1,027 passed / 0 failed / 0 flaky. The built single-file template was not
  opened by hand.

## Verified for v0.94.0

- App-only release (owner, 2026-11-14): a Cards | Tree switch on board pages
  with a live tree view of the board (REQ-BOARD-046..053), and canvas pages
  that mount only the blocks, ink and sheets near the view
  (REQ-CANVAS-047..050). Built on top of v0.93.0, which was released from
  another session while this work was in progress; the two many-scroll fixes
  are merged. No MCP change: npm and the MCP Registry were not touched.
- Tag `v0.94.0` pushed at release commit `e174fb2`. `Build & Release` run
  `43592049753` succeeded; release non-draft and reported as latest by the
  GitHub API (observed 2026-11-14). `PowerScroll.html` and `PowerNote.html`
  both 3,067,848 bytes, sha256 `58095006...0359986b`, equal to the committed
  `dist-template/index.html`; MCP tarball digest unchanged (`1f04ed04...`).
  The tag-pinned template URL answers 200.
- Pages run `43592048274` deployed `main` at `e174fb2`; the live app HTML
  contains `0.94.0`. CI run `43592048280` succeeded. A Dependabot update run
  for minimatch failed at the same time; it is unrelated to the release.
- Pre-tag evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; dev app smoke test 0 console errors. Full campaign 1,011
  passed / 1 failed of 1,012: the setup of T242 counted mounted blocks, which
  the new culling made a race; the setup was changed to wait for measured
  heights and then passed 12/12 under parallel stress and 114/114 for
  `tests/canvas`. The full campaign was not repeated after that test-only
  change, and the built single-file template was not opened by hand.

## Verified for v0.93.0

- App-only release (owner reports 2026-10-29): pages with 30-40 scrolls stay
  fast (REQ-CANVAS-046), Backspace under a list returns to the row
  (REQ-TEXT-076), visible pen cursor (REQ-DRAW-029). Release commit `4508083`
  pushed to `main`.
- Pages run `41864818304` deployed `main`; the live app HTML contains `0.93.0`
  (observed 2026-11-04).
- Tag pushes are refused from the cloud session's git connection, so the
  release was made with the new manual trigger of `release.yml`
  (`workflow_dispatch`, input `tag`): the run built `main` at `6c11f62`
  (release commit `4508083` plus ledger and workflow changes only) and
  created tag `v0.93.0` there. Release non-draft, `Latest`; `PowerScroll.html`
  and `PowerNote.html` both 3,040,270 bytes, sha256 `d350f405...af5db5d`,
  equal to the locally tested `dist-template/index.html`; MCP tarball digest
  unchanged (`1f04ed04...`).
- Pre-tag evidence: typecheck clean; lint 0 errors (35 warnings); MCP 13/13;
  bridge all passed; built template (3,040,270 bytes, sha256 `d350f405...`)
  opened from disk reports 0.93.0 with 0 console errors. Full campaign 993
  passed / 3 failed (T191 rotation, T204 x2 autosave), all three failing
  identically on the previous commit `9ff1f2a`.

## Verified for v0.92.0

- App-only release (owner: "we don't have a search functionality in
  PowerScroll"): Search button in the nav rail, page/notebook scope switch,
  Ctrl+Shift+F fixed for real keyboards, search on board pages, titles, cards,
  shape labels, image captions and diagram labels found, text matched as
  read (no markdown, case and accents ignored), results jump to the block or
  open the card. No change to the notebook format or the updater.
- Release run `40661809765` (Build & Release, tag push) succeeded in 36 s; the
  only release run for the tag. Assets non-draft; both HTML digests equal the
  locally tested `dist-template/index.html` (`5da197b6...a028a471`).
- `releases/latest` = `v0.92.0`; raw `main` `package.json` = `0.92.0`;
  tag-pinned `dist-template/index.html` = 3,036,343 bytes (updater path).
- Pages run `40661805852` succeeded; the live app HTML contains `0.92.0`.
- Before tagging: full Playwright campaign 990/990 in three 2-worker batches
  (398 + 379 + 213), no retries; MCP 13/13; bridge all passed; built template
  opened from disk with 0 console errors, Search button and Ctrl+Shift+F open
  the panel.

## Verified for v0.91.1 and v0.91.2

- App-only releases. v0.91.1 (owner: "a stronger separation for the swim
  lanes ... closer to Jira"): a header bar per lane across the columns and
  one box per lane per column. v0.91.2: a collapsed lane is only its bar.
  Pre-tag evidence: typecheck clean; lint 0 errors (40 warnings);
  Playwright `tests/board` + `tests/agent` 164/164 (v0.91.1) and
  `tests/board` 48/48 (v0.91.2), no retries. Full campaign not run. Built
  templates opened from disk reported their versions with zero console
  errors.
- Post-tag: both `Build & Release` runs succeeded; Pages deployed `main`;
  the live app reports `0.91.2`; `releases/latest` returns `v0.91.2`; the
  raw `main` package.json returns `0.91.2`. Release HTML digests equal the
  tested files: v0.91.1 `7c2e0081...` (3,027,918 bytes), v0.91.2
  `ccb49e58...` (3,028,054 bytes).

## Verified for v0.91.0

- App-only release (MCP package unchanged at 0.71.0; tarball digest equals
  v0.90.0's): board swim lanes by label (REQ-BOARD-043..045). Owner request
  2026-10-23, short path. Pre-tag evidence: typecheck clean; lint 0 errors
  (40 warnings); Playwright `tests/board` + `tests/agent` 164/164 with no
  retries after updating T225's colour test for lanes (T238 new, red
  first). **The full campaign was not run** (board-only change). The built
  template opened from disk (sha256 `efb83a2a...`) reported 0.91.0 with
  zero console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` succeeded for
  `b3785c4`; the live app page contains `0.91.0`.
- Updater paths: `releases/latest` returns `v0.91.0`; the raw `main`
  `package.json` fallback returns `0.91.0`; the tag-pinned
  `dist-template/index.html` returns 3,026,882 bytes.
- Data: no format change; lanes and their collapsed state are view state.

## Verified for v0.90.0

- App + MCP source release: nested board checklists (depth 0-3) and agent
  checklist tools (`card_checklist_add` with under/position/depth,
  `card_checklist_update`, `_remove`, `_move`, `_set`). Owner request
  2026-10-23, short path. Pre-tag evidence: typecheck clean; lint 0 errors
  (40 warnings); MCP package tests 13/13; bridge multi-agent tests all
  passed; Playwright `tests/board` + `tests/agent` 161/161 with no retries
  (T237 new, red first). **The full 964-test campaign was not run** for this
  board-only change. The built template opened from disk (sha256
  `7339f41b...`) reported 0.90.0 with zero console errors.
- Post-tag: `Build & Release` succeeded; CI and `Deploy GitHub Pages`
  succeeded for `da3a031`; the live app page contains `0.90.0`.
- Updater paths: `releases/latest` returns `v0.90.0`; the raw `main`
  `package.json` fallback returns `0.90.0`; the tag-pinned
  `dist-template/index.html` returns 3,023,781 bytes.
- Data: checklist items gain an optional `depth`; notebooks without it open
  with every item at the top level. Older apps ignore the field and show the
  items flat.
- npm / Registry: not published (npm not signed in). Agents that run the MCP
  server from this checkout get the new tools after their MCP connection
  restarts.

## Verified for v0.89.0

- App release (MCP package unchanged at 0.70.0; the release tarball digest
  equals v0.88.1's). Text blocks redesigned: ProseMirror editor with one
  renderer for editing and the finished block, markdown still the stored
  format; rendered markdown sanitised (DOMPurify); CodeMirror removed.
  Pre-tag evidence: typecheck clean; lint 0 errors (40 warnings); MCP package
  tests 13/13; bridge multi-agent tests all passed; full local Playwright
  campaign 964/964 with no retries on the release candidate, run in three
  2-worker batches (392 + 359 + 213) because a 3-worker run was stopped by the
  harness at 64/964 for low system memory (0 failures up to then); the built
  template opened from disk (sha256 `8ac8536f...`) placed, typed and bolded a
  block with zero console errors.
- Post-tag: one `Build & Release` run (39909912597) succeeded; CI and
  `Deploy GitHub Pages` succeeded for `d9a075d`; the live app page contains
  `0.89.0`.
- Updater paths: `releases/latest` returns `v0.89.0`; the raw `main`
  `package.json` fallback returns `0.89.0`; the tag-pinned
  `dist-template/index.html` returns 3,018,465 bytes, and the release HTML
  digests equal the local tested file.
- Data: no file format change. Stored text stays markdown; a block opened and
  left without changes keeps its text byte for byte. Edited blocks may gain
  `<br>` lines for blank lines and inline `<strong>`/`<em>`/`<del>` where
  markdown delimiters cannot express the formatting.

## Verified for v0.88.1

- App-only patch release (MCP package unchanged at 0.70.0; the release tarball
  digest equals v0.88.0's). Text blocks: Escape leaves editing, keeps the text
  and clears the selection, so a newly placed block can be dragged at once.
  Pre-tag evidence: typecheck clean; lint 0 errors (40 warnings); MCP package
  tests 13/13; bridge multi-agent tests all passed; full local Playwright
  campaign 876/876 with no retries on the release candidate; the built
  template opened from disk (sha256 `9f34ae47...`) placed, released and dragged
  a block with zero console errors.
- Post-tag: GitHub started `Build & Release` twice for the one tag push (runs
  39800884472 and 39800887803, same commit, one second apart). The second was
  cancelled before it ran so the two would not race to create the release; the
  first succeeded. CI and `Deploy GitHub Pages` succeeded for `532a90d`; the
  live app page contains `0.88.1`.
- Updater paths: `releases/latest` returns `v0.88.1`; the raw `main`
  `package.json` fallback returns `0.88.1`; the tag-pinned
  `dist-template/index.html` returns 3,029,511 bytes, and the release HTML
  digests equal the local tested file.
- Data: no format change.

## Verified for v0.88.0

- App-only minor release (MCP package unchanged at 0.70.0; the release tarball
  digest equals v0.87.0's). Board cards: checklist rename/reorder, card-face
  subtask preview and progress bar, drag copy that follows the pointer, a
  Details panel with status/assignee/label menus, a label filter, and a fix
  for drops between two cards. Pre-tag evidence: typecheck clean; lint 0
  errors (40 warnings); MCP package tests 13/13; bridge multi-agent tests all
  passed; board specs 43/43; full local Playwright campaign 872/872 with no
  retries; the built template opened from disk reporting 0.88.0 with zero
  console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` all succeeded for
  `c1b9912`; the live app page contains `0.88.0`.
- Updater paths: `releases/latest` returns `v0.88.0`; the raw `main`
  `package.json` fallback returns `0.88.0`; the tag-pinned
  `dist-template/index.html` returns 3,029,462 bytes.
- Data: no format change. Card `order` values are renumbered on every move,
  as before; the label filter is session state and is not saved.

## Verified for v0.87.0

- App-only minor release (MCP package unchanged at 0.70.0; the release tarball
  digest equals v0.86.1's). The text-block editor moved to CodeMirror 6 with
  new runtime dependencies (`@codemirror/*`, `@lezer/*`, `turndown`,
  `turndown-plugin-gfm`); the template grew 2,678,237 -> 3,007,877 bytes.
  Pre-tag evidence: typecheck clean; lint 0 errors (40 warnings);
  `npm audit --omit=dev` shows only the pre-existing low katex finding; MCP
  package tests 13/13; bridge multi-agent tests all passed; T219 failed 0/5 on
  the previous code and passed 5/5; new specs T219-T222 16/16; full local
  Playwright campaign 859/859 (an earlier run was 858/859 on T197, fixed
  before the final run); the built template opened from disk reporting 0.87.0
  with zero console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` all succeeded for
  `3da4a38`; the live app page contains `0.87.0`.
- Updater paths: `releases/latest` returns `v0.87.0`; the raw `main`
  `package.json` fallback returns `0.87.0`; the tag-pinned
  `dist-template/index.html` returns 3,007,877 bytes.
- Data: no format change. Text stays markdown. Setext headings
  (`Title` over `===` / `---`) no longer render as headings.

## Verified for v0.86.1

- App-only patch (MCP package unchanged at 0.70.0; the release tarball is
  byte-identical to v0.86.0's). Pre-tag evidence: typecheck clean; lint 0
  errors (40 warnings); `build:template` produced the 2,678,237-byte template
  embedding `0.86.1`; MCP package tests 13/13; bridge multi-agent tests all
  passed; T218 failed on the previous overlay (37 events) and passed on the
  fix; full local Playwright campaign 843/843; the built template opened from
  disk reporting 0.86.1 with zero console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` all succeeded for
  `2f54a88`; the live app string reports `0.86.1`.
- Updater paths: `releases/latest` returns `v0.86.1`; the raw `main`
  `package.json` fallback returns `0.86.1`; the tag-pinned
  `dist-template/index.html` answers HTTP 200 with 2,678,237 bytes.
- Data: no format change. Notebooks edited before this release keep their
  per-keystroke `updated` events; the UI shows each run as one line.

## Verified for v0.86.0

- Pre-tag evidence on the release candidate: typecheck clean; lint 0 errors
  (40 warnings); `build:template` produced the 2,677,224-byte template
  embedding `0.86.0`; MCP package tests 13/13, `npm audit` 0, `npm pack` = the
  4 intended files; bridge multi-agent tests all passed; full local
  Playwright campaign 841/841; the built template opened from disk with the
  bridge object present, Settings reporting v0.86.0, a board page opening,
  and zero console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` all succeeded for
  `817bbd5`; the live app string reports `0.86.0`.
- Updater paths: `releases/latest` returns `v0.86.0`; the raw `main`
  `package.json` fallback returns `0.86.0`; the tag-pinned
  `dist-template/index.html` answers HTTP 200 with 2,677,224 bytes.
- Behaviour change for agents: board calls without `me` (and without
  POWERNOTE_AGENT_NAME) now fail with NAME_REQUIRED; generated-looking names
  (agent-/unnamed- + 8 hex) are refused by the app.

## Verified for v0.85.0

- Pre-tag evidence on the release candidate: typecheck clean; lint 0 errors
  (40 warnings); `build:template` produced the 2,674,079-byte template
  embedding `0.85.0`; MCP package tests 9/9, `npm audit` 0, `npm pack` = the
  4 intended files; bridge multi-agent tests all passed; full local
  Playwright campaign 838/838; the built template opened from disk with the
  bridge object present, Settings reporting v0.85.0, a board page opening,
  and zero console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` all succeeded for
  `66ed75d`; the live app string reports `0.85.0`.
- Updater paths: `releases/latest` returns `v0.85.0`; the raw `main`
  `package.json` fallback returns `0.85.0`; the tag-pinned
  `dist-template/index.html` answers HTTP 200 with 2,674,079 bytes.
- New data: board cards may carry `archivedAt`; board events gain
  `archived`, `restored`, `left`.

## Verified for v0.84.0

- Pre-tag evidence on the release candidate: typecheck clean; lint 0 errors
  (40 warnings); `build:template` produced the 2,666,755-byte template
  embedding `0.84.0`; MCP package tests 8/8, `npm audit` 0, `npm pack` = the
  4 intended files; bridge multi-agent tests all passed; full local
  Playwright campaign 826/826 (the previous run on the same features was
  824/825: T153 asserted the old zoom-scaled ceiling headroom, fixed); the
  built template opened from disk with the bridge object present, Settings
  reporting v0.84.0, a board page opening, and zero console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` all succeeded for
  `f0f52d2`; the live app string reports `0.84.0`.
- Updater paths: `releases/latest` returns `v0.84.0`; the raw `main`
  `package.json` fallback returns `0.84.0`; the tag-pinned
  `dist-template/index.html` answers HTTP 200 with 2,666,755 bytes.
- Not exercised: a previously released notebook through the update path (the
  updater code did not change). New data: pages may carry `kind: 'board'` and
  `board`; an older app opening such a notebook is expected to ignore those
  fields and show the board page as an empty canvas (not tested).
- Owner verification pending: pen feel and cursor (v0.80.0), active
  highlighting on the board (v0.83.4).

## Verified for v0.81.0

- Pre-tag evidence on the release candidate: typecheck clean; lint 0 errors
  (39 warnings); `build:template` produced the 2,620,072-byte template
  embedding `0.81.0`; MCP package tests 3/3; bridge multi-agent tests all
  passed; full local Playwright campaign 812/812 (an earlier run on the same
  features was 809/812 — T97, T90 and T101 still assumed the old library and
  the old settings pop-up; fixed, plus a real library re-link bug T90 caught);
  the built template opened from disk with the bridge object present, five
  canvases, Settings reporting v0.81.0 and zero console errors.
- Post-tag: `Build & Release`, CI and `Deploy GitHub Pages` all succeeded for
  `925bf61`; the live app string reports `0.81.0`.
- Updater paths: `releases/latest` returns `v0.81.0`; the raw `main`
  `package.json` fallback returns `0.81.0`; the tag-pinned
  `dist-template/index.html` answers HTTP 200 with 2,620,072 bytes.
- Not exercised this release: a real previously released notebook through the
  update path. The updater code did not change. New this release: notebooks
  gain a stable `id` on first load and an IndexedDB recovery copy
  (`powerscroll-recovery`); the old localStorage library migrates once.
- Owner verification of the pen feel, the cursor and the shape preview is
  pending (owner chose to test after the release).

## Verified for v0.73.0

- Pre-tag evidence on the release commit: typecheck clean; lint 0 errors
  (35 warnings); `build:template` produced the 2,595,875-byte template
  embedding `0.73.0`; MCP package tests 3/3; bridge multi-agent tests all
  passed; full local Playwright campaign 778/779 (T82 revert failed once
  under load, then 4/4 on two isolated reruns); the built template opened
  from disk with the bridge object present, five canvases and zero console
  errors.
- Post-tag: `Build & Release` run succeeded for `0deac07`; CI succeeded for
  `0deac07`; Pages deployed from `0deac07`; the live app string reports
  `0.73.0`.
- Updater paths: `releases/latest` returns `v0.73.0`; the raw `main`
  `package.json` fallback returns `0.73.0`; the tag-pinned
  `dist-template/index.html` (used by the in-app update and the extension
  fetch) answers HTTP 200 with 2,595,875 bytes.
- Not exercised this release: a real previously released notebook through the
  update path. The updater code did not change since `v0.67.0`, where that
  path was verified with a `v0.63.1` notebook.
- Open Dependabot alerts at release time (root `package-lock.json`, all
  transitive development dependencies: postcss, vite 8.0.x, js-yaml,
  brace-expansion, nanoid 3 under postcss). None ship in the single-file
  build; the app's own `nanoid` is 5.1.16. Dependabot opened a nanoid bump
  branch the same day.

## Compatibility and migration verified for the public launch (v0.67.0)

- Existing PowerNote notebooks remain supported; compatibility-sensitive
  embedded ids and bridge protocol identifiers were retained.
- A real `v0.63.1` notebook was updated through the GitHub release path to the
  PowerScroll public release with its content and version preserved.
- The `v0.67.0` local regression campaign completed with 738/738 Playwright
  tests passing before release.
- MCP `0.67.1` passed 3/3 package tests before npm and Registry publication.
- CI and Pages both completed successfully for commit `d75638f` after the MCP
  Registry metadata correction.

## Installation and discovery

Run the current bridge without a global installation:

```bash
npx -y powerscroll-mcp
```

The npm package hosts the executable. The official MCP Registry hosts discovery
metadata that points to the `powerscroll.mcpb` bundle on the GitHub release. A GitHub release attachment is
also retained as a transparent fallback, but it can trail an MCP-only patch and
must not be described as the npm latest version without verification.

## Live verification commands

```bash
gh release view v0.73.0 --repo CynaCons/PowerScroll --json tagName,publishedAt,url,assets
gh api repos/CynaCons/PowerScroll/pages
npm view powerscroll-mcp name version dist-tags time --json
curl "https://registry.modelcontextprotocol.io/v0.1/servers?search=powerscroll&version=latest"
curl -sI https://raw.githubusercontent.com/CynaCons/PowerScroll/v0.73.0/dist-template/index.html
```

For the required order and release decisions, see [`RELEASING.md`](RELEASING.md).
