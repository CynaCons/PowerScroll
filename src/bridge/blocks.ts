/**
 * Block layout for agent-authored notes.
 *
 * A "block" is one text node holding a markdown chunk (a paragraph, a bullet
 * list, a checklist, a heading). Blocks stack vertically down the A4 page
 * guide at full page width — the same convention as a hand-placed text block,
 * whose default width is already one page (see DEFAULT_TEXT_WIDTH).
 *
 * Heights are measured synchronously against the real stylesheet before a
 * block is placed. TextNode does its own measurement, but only ~60ms later on
 * a timer — an agent appending blocks back to back would stack each one
 * against the previous block's not-yet-corrected height and overlap them.
 */

import type { CanvasNode, ScrollRecord, Stroke, TextNodeData } from '../types/data';
import { A4_WIDTH, MIN_TEXT_HEIGHT, columnAt, columnLeft, columnWidth } from '../utils/pageLayout';
import { defaultTextOptions } from '../utils/defaults';
import { generateId } from '../utils/ids';
import { measureMarkdownHeight } from '../utils/renderMarkdown';

/** Vertical gap between consecutive agent-authored blocks. */
export const BLOCK_GAP = 12;

/** Inset from the top of the A4 page guide for the first block on a page. */
export const BLOCK_TOP_INSET = 48;

/** Rough advance width of Inter at the default 16px, used for wrap estimates. */
const AVG_CHAR_WIDTH = 8.2;

/** Rendered line box for the default 16px text. */
const EST_LINE_HEIGHT = 24;

/**
 * Character-counting fallback used only when there is no DOM to measure in.
 */
function estimateFromText(markdown: string, width: number): number {
  const cols = Math.max(1, Math.floor(width / AVG_CHAR_WIDTH));
  let lines = 0;
  for (const line of markdown.split('\n')) {
    // A blank source line still produces a small gap once rendered.
    lines += line.length === 0 ? 1 : Math.ceil(line.length / cols);
  }
  return Math.max(MIN_TEXT_HEIGHT, lines * EST_LINE_HEIGHT);
}

/**
 * Height a markdown chunk will occupy at a given width, with the given text
 * options (they affect it — font size and family change the metrics).
 *
 * Measured for real against the live stylesheet where possible — a character
 * estimate is hopeless for headings and lists (an `# H1` is roughly double a
 * body line), and getting it wrong makes agent-appended blocks overlap.
 */
export function blockHeight(
  markdown: string,
  width = A4_WIDTH,
  data: Pick<TextNodeData, 'fontSize' | 'fontFamily' | 'fontStyle' | 'fill'> = defaultTextOptions,
): number {
  return (
    measureMarkdownHeight(markdown, width, data) ?? estimateFromText(markdown, width)
  );
}

/** Left edge of an A4 page-guide column, matching PageGuides. */
export function columnX(column: number, scrolls?: readonly ScrollRecord[]): number {
  return columnLeft(column, scrolls);
}

/**
 * Which A4 column a node sits in. Resolves through the same `columnAt` the
 * page guides and scroll records use, so the bridge and the visible guides
 * always agree on where column boundaries are.
 */
export function columnOf(node: CanvasNode, scrolls?: readonly ScrollRecord[]): number {
  return columnAt(node.x, scrolls);
}

/**
 * Y coordinate for the next block appended to a column: below everything
 * already in THAT column, so agent writes never land on top of existing (or
 * hand-placed) content.
 *
 * Scoped per column on purpose — measuring against the whole page would push
 * the first block of column 1 down past all of column 0's content, leaving a
 * large gap at the top of an otherwise empty column.
 */
export function nextBlockY(nodes: CanvasNode[], column = 0, scrolls?: readonly ScrollRecord[]): number {
  let bottom = BLOCK_TOP_INSET;
  let found = false;
  for (const node of nodes) {
    if (columnOf(node, scrolls) !== column) continue;
    found = true;
    bottom = Math.max(bottom, node.y + (node.height || MIN_TEXT_HEIGHT));
  }
  return found ? bottom + BLOCK_GAP : BLOCK_TOP_INSET;
}

/**
 * Build a text node for a markdown block, positioned at the foot of whatever is
 * already in the target column.
 */
export function createBlockNode(
  markdown: string,
  existing: CanvasNode[],
  column = 0,
  scrolls?: readonly ScrollRecord[],
): CanvasNode {
  const data: TextNodeData = { ...defaultTextOptions, text: markdown };
  // As wide as the scroll it lands in (REQ-SCROLL-046): a narrowed scroll used to
  // get A4-wide blocks that ran into the next one.
  const width = columnWidth(column, scrolls);
  return {
    id: generateId(),
    type: 'text',
    x: columnX(column, scrolls),
    y: nextBlockY(existing, column, scrolls),
    width,
    height: blockHeight(markdown, width, data),
    layer: 3,
    data,
  };
}

/**
 * A free drawing (`draw`, REQ-AGENT-085) has no frame. Its first shape stands in
 * for one: that shape's id is the group id, exactly as a diagram frame's is, so
 * the rest of the drawing rides with it and its words are not page content.
 */
export function leadsDrawing(node: CanvasNode): boolean {
  return node.type !== 'diagram' && node.groupId === node.id;
}

/** Ids of diagram frames and free drawings: the groups whose text is chrome, not content. */
export function diagramFrameIds(nodes: CanvasNode[]): Set<string> {
  const ids = new Set<string>();
  for (const n of nodes) if (n.type === 'diagram' || leadsDrawing(n)) ids.add(n.id);
  return ids;
}

/**
 * The room a node takes in its scroll. For the shape leading a free drawing
 * that is the whole drawing; for anything else, the node as it is.
 */
export function occupied(node: CanvasNode, nodes: readonly CanvasNode[], strokes: readonly Stroke[] = []): CanvasNode {
  if (!leadsDrawing(node)) return node;
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  const cover = (x: number, y: number) => {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x);
    y1 = Math.max(y1, y);
  };
  for (const n of nodes) {
    if (n.groupId !== node.id) continue;
    cover(n.x, n.y);
    cover(n.x + n.width, n.y + n.height);
  }
  for (const s of strokes) {
    if (s.groupId !== node.id) continue;
    for (let i = 0; i < s.points.length; i += 2) cover(s.points[i], s.points[i + 1]);
  }
  return { ...node, x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/**
 * A free-standing text block: not a diagram label.
 *
 * Every diagram label is a `type:'text'` node carrying the frame's `groupId`.
 * Including those in `read_page` leaked them as fake content and attributed
 * the label's own x as the block's scroll. Only DIAGRAM-owned text is chrome,
 * though: a user's Ctrl+G group of ordinary text blocks is still content —
 * excluding every grouped text node would make grouped notes invisible to
 * agents, which is data hidden, not noise removed.
 */
export function isContentBlock(node: CanvasNode, diagramIds: Set<string>): boolean {
  if (node.type !== 'text') return false;
  return !node.groupId || !diagramIds.has(node.groupId);
}

function compareReadingOrder(a: CanvasNode, b: CanvasNode): number {
  const colDiff = columnOf(a) - columnOf(b);
  if (colDiff !== 0) return colDiff;
  if (Math.abs(a.y - b.y) > 20) return a.y - b.y;
  return a.x - b.x;
}

/**
 * Content text nodes on a page in reading order: column by column, top to
 * bottom within each. Column-major rather than pure top-to-bottom, so a
 * two-column page reads as two pages rather than interleaving the columns
 * line by line. Group-owned text (diagram labels, grouped marks) is excluded.
 */
export function orderedTextNodes(nodes: CanvasNode[]): CanvasNode[] {
  const diagrams = diagramFrameIds(nodes);
  return nodes.filter((n) => isContentBlock(n, diagrams)).sort(compareReadingOrder);
}

/**
 * Diagram frames and free drawings in the same reading order as blocks. Members stay out of
 * this list — they are reached via `read_diagram`.
 */
export function orderedDiagramFrames(nodes: CanvasNode[]): CanvasNode[] {
  return nodes.filter((n) => n.type === 'diagram' || leadsDrawing(n)).sort(compareReadingOrder);
}

/**
 * A free-standing image: not a diagram-owned member.
 *
 * Same chrome rule as `isContentBlock` — only DIAGRAM-owned images are
 * hidden (they are frame contents). A user's Ctrl+G group of ordinary
 * images is still listed.
 */
export function isTopLevelImage(node: CanvasNode, diagramIds: Set<string>): boolean {
  if (node.type !== 'image') return false;
  return !node.groupId || !diagramIds.has(node.groupId);
}

/** Top-level images in the same reading order as blocks / diagrams. */
export function orderedImageNodes(nodes: CanvasNode[]): CanvasNode[] {
  const diagrams = diagramFrameIds(nodes);
  return nodes.filter((n) => isTopLevelImage(n, diagrams)).sort(compareReadingOrder);
}
