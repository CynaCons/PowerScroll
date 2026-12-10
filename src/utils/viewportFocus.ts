/**
 * Viewport moves that navigation UI shares.
 *
 * The sidebar and the outline both need "put this bit of canvas on screen", and
 * they must agree — a scroll click and a heading click landing at different
 * offsets would read as a bug. Both resolve through here.
 *
 * Zoom is never changed. A jump that also rescaled would cost the reader their
 * sense of where they are in the document, which is the one thing navigation
 * has to preserve.
 */

import { useCanvasStore } from '../stores/useCanvasStore';
import { useWorkspaceStore } from '../stores/useWorkspaceStore';
import { A4_WIDTH, columnLeft, columnWidth } from './pageLayout';

/** Where a jumped-to heading lands, measured from the top of the viewport. */
export const HEADING_INSET = 96;

/** Where the top of a scroll lands, leaving its title header visible. */
export const SCROLL_TOP_INSET = 24;

function canvasWidth(): number {
  const el = document.querySelector('.infinite-canvas');
  return el?.clientWidth ?? window.innerWidth;
}

/**
 * A focus asked for while no canvas is on screen (REQ-HIER-027).
 *
 * A board or plan page renders no canvas. Opening a scroll from there switches
 * page and focuses in the same tick, before the new canvas has mounted or been
 * measured — so the focus would centre on the window, not the canvas, and the
 * stage would mount at the origin: the first scroll. It waits here instead,
 * keyed to its page, until the canvas reports a size.
 */
let pending: { pageId: string | null; run: () => void } | null = null;

function canvasReady(): boolean {
  const el = document.querySelector('.infinite-canvas');
  return !!el && el.clientWidth > 0;
}

function whenCanvasReady(run: () => void): void {
  if (canvasReady()) {
    pending = null;
    run();
    return;
  }
  pending = { pageId: useWorkspaceStore.getState().activePageId, run };
}

/** Run a waiting focus. Called by the canvas once its stage has a size. */
export function runPendingFocus(): void {
  const waiting = pending;
  if (!waiting) return;
  pending = null;
  // A focus for a page the reader has since left is stale.
  if (waiting.pageId !== useWorkspaceStore.getState().activePageId) return;
  waiting.run();
}

/**
 * Centre a canvas column horizontally and place `y` at `inset` from the top.
 */
function focus(x: number, y: number, inset: number, width = A4_WIDTH): void {
  const { viewport, setViewport } = useCanvasStore.getState();
  const scale = viewport.scale;

  setViewport({
    x: canvasWidth() / 2 - (x + width / 2) * scale,
    y: inset - y * scale,
    scale,
  });
}

/** Bring the top of a scroll's column into view. */
export function focusScrollStart(column: number): void {
  whenCanvasReady(() => {
    const scrolls = useWorkspaceStore.getState().getActivePage()?.scrolls;
    focus(columnLeft(column, scrolls), 0, SCROLL_TOP_INSET, columnWidth(column, scrolls));
  });
}

/** Bring a heading into view, near the top of the canvas. */
export function focusHeading(x: number, y: number): void {
  whenCanvasReady(() => focus(x, y, HEADING_INSET));
}
