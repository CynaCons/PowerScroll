# SRS: Storefront (GitHub Pages site)

**Project:** PowerScroll (formerly PowerNote)
**Version:** 0.76.0
**Date:** 2026-09-05

## Purpose

The public storefront at `site/` is what GitHub Pages serves at the repository
root. Its single job is to get a visitor to open the live notebook (`./app/`)
or download `PowerScroll.html`. It is plain static HTML and CSS copied verbatim
by `.github/workflows/pages.yml`; nothing in `src/` renders it.

Since 2026-12-13 the page is built on the shared Power tools site system
(`site/family/`: `power.css`, `power.js`, fonts, marks), which is identical in
all nine Power tools repositories (PowerGit keeps its copy in `website/public/family/`).
Change it in one repository and copy it to the other eight. Design rules, so a future edit does not drift back to a
template: the palette is the diagram token set (`src/diagram/tokens.ts`), each
tool adds one hue (PowerScroll: the app's selection blue) for its mark, kicker
and frame stripe, and ACCENT (`#B4552D`) marks the one genuine hazard (a
notebook is executable HTML) and is never decoration.

## Requirements

| ID | Description | Priority | Test Ref |
|----|-------------|----------|----------|
| REQ-SITE-001 | *Superseded 2026-12-13 by REQ-SITE-007 (family layout).* The hero shall be laid out as a PowerScroll canvas: at least three named scrolls (title band, paper surface) standing side by side on the canvas ground, the first one carrying the headline and the primary actions | Must | — |
| REQ-SITE-002 | *Superseded 2026-12-13: the hero has no resizable scrolls.* Each hero scroll shall be resizable by dragging the handle at the right edge of its title band, and by arrow keys when the handle is focused, mirroring the app's own scroll-resize gesture (REQ-SCROLL widths); width shall be clamped to a readable range | Must | — |
| REQ-SITE-003 | The primary action shall link to the live notebook (`./app/`) and the secondary action to the latest `PowerScroll.html` release download; the header and the closing call to action shall use the same labels as the hero | Must | T200 |
| REQ-SITE-004 | The page shall keep its discovery metadata: `<title>`, `description`, canonical URL, Open Graph tags and the `SoftwareApplication` JSON-LD block | Must | T200 |
| REQ-SITE-005 | Every product screenshot on the page shall be captured from the running app (never mocked in HTML), and the page shall load with no console errors when served from disk | Must | T200 |
| REQ-SITE-006 | The page shall present the agent board (cards, lanes) and the plan page with screenshots captured from the hosted demo notebook, and the bridge tools table shall list the board tools | Should | T200 |
| REQ-SITE-007 | The page shall use the shared Power tools site system (`site/family/`): a family bar linking all nine Power tools with PowerScroll marked as current, the PowerScroll header, a hero with the headline and primary actions above a captured screenshot, and a section with one card per tool and the family diagram. The family is named "Power Tools for AI agents" in full, and the page title is the tool's name plus what it does, the same words as the README and the MCP Registry title | Must | T200 |
| REQ-SITE-008 | The page shall follow the visitor's light or dark system theme, and a theme switch in the family bar shall cycle Auto, Light and Dark, remembered across visits and applied before first paint | Must | T200 |
