/**
 * `draw`: an agent draws freely on the canvas, or into an existing diagram.
 *
 * Items are drawn in the order given, one by one (see canvas/reveal.ts), but
 * they are all in the notebook when the call returns. Coordinates are relative
 * to the drawing's own top-left corner, so an agent never needs page positions.
 */
import type { CanvasNode, DiagramNodeData, ShapeNodeData, ShapeType, Stroke, TextNodeData } from '../types/data';
import { undoBatchEnd, undoBatchStart, useCanvasStore } from '../stores/useCanvasStore';
import { useDrawStore } from '../stores/useDrawStore';
import { fixedPointFor, type Point } from '../utils/arrowBinding';
import { generateId } from '../utils/ids';
import { FRAME_PAD, FRAME_TITLE_H } from '../diagram/canvasOps';
import { INK, LINE_PALETTE, MUTED, PALETTE, STROKE_ENTITY } from '../diagram/tokens';
import { cornerRadiusFor, labelInk, polygonPoints } from '../canvas/shapeLook';
import { MARKDOWN_PADDING } from '../utils/renderMarkdown';
import { blockHeight, leadsDrawing, occupied } from './blocks';
import { BridgeCommandError, type DrawResult } from './protocol';

const SOLID = ['rect', 'circle', 'diamond', 'triangle'];
const KINDS = [...SOLID, 'arrow', 'line', 'text', 'ink'];
const MAX_ITEMS = 200;
const FONT = 'Inter, system-ui, sans-serif';

type Item = Record<string, unknown>;

/**
 * What this session knows of each drawing: the agent's names, and where the
 * drawing's corner is relative to the node it hangs on (the person may drag it).
 * Lost on reload; a drawing then goes on from its own bounds and node ids.
 */
const drawings = new Map<string, { names: Map<string, string>; dx: number; dy: number }>();

/** The page position `draw` counts x and y from, for a frame or a drawing's leading shape. */
export function drawOrigin(node: CanvasNode, nodes: readonly CanvasNode[], strokes?: readonly Stroke[]): Point {
  if (node.type === 'diagram') return { x: node.x + FRAME_PAD, y: node.y + FRAME_TITLE_H + FRAME_PAD };
  const known = drawings.get(node.id);
  if (known) return { x: node.x - known.dx, y: node.y - known.dy };
  const { x, y } = occupied(node, nodes, strokes);
  return { x, y };
}

function bad(index: number, message: string): never {
  throw new BridgeCommandError('BAD_PARAMS', `items[${index}]: ${message}`);
}

function num(item: Item, key: string, index: number, fallback?: number): number {
  const value = item[key] ?? fallback;
  if (typeof value !== 'number' || !Number.isFinite(value)) bad(index, `"${key}" must be a number`);
  return value as number;
}

const str = (item: Item, key: string) => (typeof item[key] === 'string' ? (item[key] as string) : undefined);

interface Colours { fill: string; stroke: string; line: string; words: string }

/** A named colour in the shade each kind of mark needs; a hex is used exactly as given. */
function colours(item: Item, index: number): Colours {
  const name = str(item, 'color') ?? 'ink';
  if (/^#[0-9a-f]{6}$/i.test(name)) return { fill: 'transparent', stroke: name, line: name, words: name };
  if (!Object.keys(PALETTE).includes(name)) bad(index, `unknown color "${name}". Use ${Object.keys(PALETTE).join(', ')} or #rrggbb.`);
  const pair = PALETTE[name as keyof typeof PALETTE];
  return { ...pair, line: LINE_PALETTE[name as keyof typeof PALETTE], words: name === 'ink' ? INK : labelInk('transparent', pair.stroke) };
}

let ruler: CanvasRenderingContext2D | null = null;
function textWidth(text: string, size: number, bold: boolean): number {
  ruler ??= document.createElement('canvas').getContext('2d');
  if (!ruler) return text.length * size * 0.6;
  ruler.font = `${bold ? 700 : 400} ${size}px ${FONT}`;
  return Math.max(...text.split('\n').map((line) => ruler!.measureText(line).width));
}

function textNode(x: number, y: number, text: string, size: number, bold: boolean, fill: string, width?: number): CanvasNode {
  const data: TextNodeData = { text, fontSize: size, fontFamily: FONT, fontStyle: bold ? 'bold' : 'normal', fill };
  const w = width ?? Math.ceil(textWidth(text, size, bold)) + 2 * MARKDOWN_PADDING + 8;
  return { id: generateId(), type: 'text', x, y, width: w, height: blockHeight(text, w, data), layer: 5, data };
}

/** Where the ray from `from` (inside the shape) along `dir` leaves the shape's outline. */
function edgeFrom(node: CanvasNode, from: Point, dir: Point): Point {
  if (dir.x === 0 && dir.y === 0) return from;
  const { x, y, width: w, height: h } = node;
  const kind = node.type === 'shape' ? (node.data as ShapeNodeData).shapeType : 'rect';
  if (kind === 'circle') {
    const px = (from.x - x - w / 2) / (w / 2);
    const py = (from.y - y - h / 2) / (h / 2);
    const dx = dir.x / (w / 2);
    const dy = dir.y / (h / 2);
    const a = dx * dx + dy * dy;
    const b = px * dx + py * dy;
    const t = (-b + Math.sqrt(Math.max(0, b * b - a * (px * px + py * py - 1)))) / a;
    return { x: from.x + dir.x * t, y: from.y + dir.y * t };
  }
  const corners = kind === 'diamond' || kind === 'triangle' ? polygonPoints(kind, w, h) : [0, 0, w, 0, w, h, 0, h];
  let far = 0;
  for (let i = 0; i < corners.length; i += 2) {
    const [ax, ay] = [corners[i], corners[i + 1]];
    const [bx, by] = [corners[(i + 2) % corners.length], corners[(i + 3) % corners.length]];
    const ex = bx - ax;
    const ey = by - ay;
    const cross = dir.x * ey - dir.y * ex;
    if (cross === 0) continue;
    const qx = x + ax - from.x;
    const qy = y + ay - from.y;
    const t = (qx * ey - qy * ex) / cross;
    const u = (qx * dir.y - qy * dir.x) / cross;
    if (u >= -1e-9 && u <= 1 + 1e-9) far = Math.max(far, t);
  }
  return { x: from.x + dir.x * far, y: from.y + dir.y * far };
}

/** Centres this close to level (or plumb) get a straight arrow instead of a slightly tilted one. */
const NEARLY_STRAIGHT = 12;

export interface DrawOutcome {
  result: Omit<DrawResult, 'sectionId' | 'pageId'>;
  steps: string[][];
}

/** Draws on the page the stores hold; the caller has already navigated there. */
export function drawItems(rawItems: unknown, drawingId: string | undefined, freeSpot: Point): DrawOutcome {
  if (!Array.isArray(rawItems) || rawItems.length === 0 || rawItems.length > MAX_ITEMS) {
    throw new BridgeCommandError('BAD_PARAMS', `"items" must be a list of 1 to ${MAX_ITEMS} items`);
  }
  const canvas = useCanvasStore.getState();
  const target = drawingId ? canvas.nodes.find((n) => n.id === drawingId) : undefined;
  if (drawingId && !(target && (target.type === 'diagram' || leadsDrawing(target)))) {
    throw new BridgeCommandError('NOT_FOUND', `No drawing or diagram with id "${drawingId}" on this page. Leave drawingId out to start a new drawing.`);
  }
  const frame = target?.type === 'diagram' ? target : undefined;
  if (frame && (frame.data as DiagramNodeData).render) {
    throw new BridgeCommandError('UNSUPPORTED', 'This diagram is a rendered picture with no shapes of its own. Draw beside it instead.');
  }
  const origin = target ? drawOrigin(target, canvas.nodes, useDrawStore.getState().strokes) : freeSpot;
  const names = new Map(drawings.get(drawingId ?? '')?.names);
  const groupId = drawingId ?? generateId();

  const nodes: CanvasNode[] = [];
  const strokes: Stroke[] = [];
  const steps: string[][] = [];
  const add = (node: CanvasNode) => {
    // A new drawing hangs on its first shape, which carries the group's id (see leadsDrawing).
    const id = !target && nodes.length === 0 ? groupId : node.id;
    nodes.push({ ...node, id, groupId });
    return id;
  };
  const find = (ref: string, index: number) => {
    const id = names.get(ref) ?? ref;
    return nodes.find((n) => n.id === id) ?? canvas.nodes.find((n) => n.id === id)
      ?? bad(index, `nothing is called "${ref}". Draw it first, or give x, y, x2, y2.`);
  };

  rawItems.forEach((raw, index) => {
    if (!raw || typeof raw !== 'object') bad(index, 'must be an object');
    const item = raw as Item;
    const kind = str(item, 'kind') ?? '';
    if (!KINDS.includes(kind)) bad(index, `"kind" must be one of ${KINDS.join(', ')}`);
    const { fill, stroke, line, words } = colours(item, index);
    const label = str(item, 'label');
    const step: string[] = [];

    if (SOLID.includes(kind)) {
      const width = num(item, 'w', index, 160);
      const height = num(item, 'h', index, 64);
      if (width <= 0 || height <= 0) bad(index, '"w" and "h" must be above 0');
      step.push(add({
        id: generateId(), type: 'shape', layer: 3, width, height,
        x: origin.x + num(item, 'x', index), y: origin.y + num(item, 'y', index),
        data: {
          shapeType: kind as ShapeType, fill, stroke, strokeWidth: STROKE_ENTITY,
          strokeDash: item.dashed ? [5, 4] : [], cornerRadius: cornerRadiusFor(kind as ShapeType),
          ...(label ? { label: { text: label, fontSize: num(item, 'size', index, 14) } } : {}),
        },
      }));
    } else if (kind === 'text') {
      const text = str(item, 'text') ?? label ?? bad(index, '"text" is missing');
      step.push(add(textNode(
        origin.x + num(item, 'x', index), origin.y + num(item, 'y', index),
        text, num(item, 'size', index, 14), item.bold === true, words,
        item.w === undefined ? undefined : num(item, 'w', index),
      )));
    } else if (kind === 'ink') {
      const points = item.points;
      if (!Array.isArray(points) || points.length < 2 || !points.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))) {
        bad(index, '"points" must be a list of at least two [x, y] pairs');
      }
      const id = generateId();
      strokes.push({
        id, groupId, color: line, strokeWidth: num(item, 'width', index, 3),
        points: (points as number[][]).flatMap(([x, y]) => [origin.x + x, origin.y + y]),
      });
      step.push(id);
    } else {
      const from = str(item, 'from');
      const to = str(item, 'to');
      const start = from ? find(from, index) : null;
      const end = to ? find(to, index) : null;
      const middle = (n: CanvasNode) => ({
        x: n.x + n.width / 2,
        // A triangle's middle is where its weight and its label sit, not half its height.
        y: n.y + n.height * ((n.data as ShapeNodeData).shapeType === 'triangle' ? 2 / 3 : 1 / 2),
      });
      const a0 = start ? middle(start) : { x: origin.x + num(item, 'x', index), y: origin.y + num(item, 'y', index) };
      const b0 = end ? middle(end) : { x: origin.x + num(item, 'x2', index), y: origin.y + num(item, 'y2', index) };
      if (start && end) {
        for (const axis of ['x', 'y'] as const) {
          const off = Math.abs(a0[axis] - b0[axis]);
          const span = Math.min(...[start, end].map((n) => (axis === 'x' ? n.width : n.height)));
          if (off > 0 && off <= Math.min(NEARLY_STRAIGHT, span / 4)) a0[axis] = b0[axis] = (a0[axis] + b0[axis]) / 2;
        }
      }
      const a = start ? edgeFrom(start, a0, { x: b0.x - a0.x, y: b0.y - a0.y }) : a0;
      const b = end ? edgeFrom(end, b0, { x: a0.x - b0.x, y: a0.y - b0.y }) : b0;
      step.push(add({
        id: generateId(), type: 'shape', layer: 4, x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y,
        data: {
          shapeType: kind as ShapeType, fill: 'transparent', stroke: line, strokeWidth: STROKE_ENTITY, strokeDash: item.dashed ? [5, 4] : [],
          startBinding: start ? { elementId: start.id, fixedPoint: fixedPointFor(start, a) } : null,
          endBinding: end ? { elementId: end.id, fixedPoint: fixedPointFor(end, b) } : null,
        },
      }));
      if (label) {
        const note = textNode(0, 0, label, 12, false, MUTED);
        // Above a flat line, beside a steep one, so the words never sit on it.
        const flat = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
        note.x = (a.x + b.x) / 2 - (flat ? note.width / 2 : 0);
        note.y = (a.y + b.y) / 2 - (flat ? note.height : note.height / 2);
        step.push(add(note));
      }
    }
    const name = str(item, 'id');
    if (name) names.set(name, step[0]);
    steps.push(step);
  });

  if (!target && nodes.length === 0) {
    throw new BridgeCommandError('BAD_PARAMS', 'A new drawing needs at least one shape, arrow or text besides ink.');
  }

  // Everything parsed: commit as one undo.
  undoBatchStart();
  try {
    for (const node of nodes) useCanvasStore.getState().addNode(node);
    for (const s of strokes) useDrawStore.getState().addStroke(s);
    if (frame) {
      const right = Math.max(frame.x + frame.width, ...nodes.map((n) => Math.max(n.x, n.x + n.width) + FRAME_PAD));
      const bottom = Math.max(frame.y + frame.height, ...nodes.map((n) => Math.max(n.y, n.y + n.height) + FRAME_PAD));
      if (right > frame.x + frame.width || bottom > frame.y + frame.height) {
        useCanvasStore.getState().updateNode(frame.id, { width: right - frame.x, height: bottom - frame.y });
      }
    }
  } finally {
    undoBatchEnd();
  }

  const lead = target ?? nodes[0];
  drawings.set(groupId, { names, dx: lead.x - origin.x, dy: lead.y - origin.y });
  return { result: { drawingId: groupId, drawn: steps.length, ids: steps.map((s) => s[0]) }, steps };
}
