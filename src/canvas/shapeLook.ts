/**
 * How shapes look: the paths ShapeNode and ShapePreview both draw, and the
 * colour a label takes. Only looks; the geometry other code measures against
 * (bindings, label boxes, exports) stays the plain outline.
 */
import type Konva from 'konva';
import type { CanvasNode, ShapeOptions, ShapeType } from '../types/data';
import { INK, LINK, PALETTE, PAPER, RADIUS_ENTITY, RADIUS_POINTED } from '../diagram/tokens';

type Pt = readonly [number, number];

/** How far an attached arrow stops short of the shape it points at. */
export const ARROW_GAP = 4;

const rgb = (hex: string): number[] | null =>
  (/^#[0-9a-f]{6}$/i.test(hex) ? [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) : null);

function luminance(hex: string): number | null {
  const c = rgb(hex);
  if (!c) return null;
  const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Words inside a shape: a dark shade of its outline, or white on a dark fill. */
export function labelInk(fill: string, stroke: string): string {
  const ground = luminance(fill);
  if (ground !== null && ground < 0.3) return PAPER;
  const from = rgb(stroke);
  const ink = rgb(INK)!;
  if (!from) return stroke;
  return `#${from.map((v, i) => Math.round(v * 0.4 + ink[i] * 0.6).toString(16).padStart(2, '0')).join('')}`;
}

export function cornerRadiusFor(kind: ShapeType): number {
  if (kind === 'rect') return RADIUS_ENTITY;
  return kind === 'triangle' || kind === 'diamond' ? RADIUS_POINTED : 0;
}

interface Drag { x: number; y: number; w: number; h: number }

/**
 * The colours a shape dragged out by hand gets. The toolbar's choice, except
 * that the untouched default stays out of the way: an arrow takes the darker
 * link colour, and a shape drawn over an image or around other shapes has no
 * fill, so circling something never hides it.
 */
export function newShapeColours(options: ShapeOptions, box: Drag, nodes: readonly CanvasNode[]): { fill: string; stroke: string } {
  const { fill, stroke, shapeType } = options;
  if (shapeType === 'arrow' || shapeType === 'line') return { fill, stroke: stroke === PALETTE.ink.stroke ? LINK : stroke };
  if (fill !== PALETTE.ink.fill) return { fill, stroke };
  const covers = nodes.some((n) => {
    if (n.type === 'text') return false;
    const x0 = Math.min(n.x, n.x + n.width);
    const y0 = Math.min(n.y, n.y + n.height);
    const x1 = Math.max(n.x, n.x + n.width);
    const y1 = Math.max(n.y, n.y + n.height);
    if (n.type === 'image') return x0 < box.x + box.w && x1 > box.x && y0 < box.y + box.h && y1 > box.y;
    return x0 >= box.x && x1 <= box.x + box.w && y0 >= box.y && y1 <= box.y + box.h;
  });
  return { fill: covers ? 'transparent' : fill, stroke };
}

/** Corners as a Konva Line takes them: x0, y0, x1, y1, ... */
export function polygonPoints(kind: 'triangle' | 'diamond', w: number, h: number): number[] {
  return kind === 'triangle' ? [w / 2, 0, w, h, 0, h] : [w / 2, 0, w, h / 2, w / 2, h, 0, h / 2];
}

/** Paints a closed Konva Line with its corners rounded by up to `radius`. */
export function roundedPolygon(radius: number) {
  return (ctx: Konva.Context, shape: Konva.Shape) => {
    const flat = (shape as Konva.Line).points();
    const n = flat.length / 2;
    const points = Array.from({ length: n }, (_, i): Pt => [flat[2 * i], flat[2 * i + 1]]);
    const side = Math.min(...points.map((p, i) => Math.hypot(points[(i + 1) % n][0] - p[0], points[(i + 1) % n][1] - p[1])));
    ctx.beginPath();
    points.forEach((corner, i) => {
      const next = points[(i + 1) % n];
      const after = points[(i + 2) % n];
      if (i === 0) ctx.moveTo((corner[0] + next[0]) / 2, (corner[1] + next[1]) / 2);
      // The arc's reach along a side grows as the corner sharpens; cap it at a third of the side.
      const a = Math.atan2(corner[1] - next[1], corner[0] - next[0]);
      const b = Math.atan2(after[1] - next[1], after[0] - next[0]);
      const half = Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) / 2;
      ctx.arcTo(next[0], next[1], after[0], after[1], Math.min(radius, (side / 3) * Math.tan(half)));
    });
    ctx.closePath();
    ctx.fillStrokeShape(shape);
  };
}

/**
 * Paints a Konva Arrow as a shaft and a slim head with soft corners; only the
 * shaft is dashed. It reads the arrow's points as they are now, because live
 * drawing shortens them while the arrow appears (canvas/reveal.ts).
 */
export function arrowPath(startGap = 0, endGap = 0) {
  return (ctx: Konva.Context, shape: Konva.Shape) => {
    const [x0, y0, x1, y1] = (shape as Konva.Arrow).points();
    const w = x1 - x0;
    const h = y1 - y0;
    const strokeWidth = shape.strokeWidth();
    const dash = shape.dash() ?? [];
    const length = Math.hypot(w, h);
    if (length === 0) return;
    const ux = w / length;
    const uy = h / length;
    const colour = shape.stroke() as string;
    // A short arrow keeps some shaft: the gaps and the head give way first.
    const fit = Math.min(1, length / (4 * (startGap + endGap) + 1e-6));
    const from = startGap * fit;
    const tip = length - endGap * fit;
    const head = Math.min(6 + strokeWidth * 2.4, (tip - from) * 0.6);
    const wing = head * 0.42;
    const soft = Math.min(strokeWidth, head / 4);
    const at = (along: number, across: number): Pt => [x0 + ux * along - uy * across, y0 + uy * along + ux * across];
    const c = ctx._context;
    c.save();
    c.strokeStyle = colour;
    c.fillStyle = colour;
    c.lineJoin = 'round';
    c.lineCap = dash.length ? 'butt' : 'round';
    c.lineWidth = strokeWidth;
    c.setLineDash(dash);
    c.beginPath();
    c.moveTo(...at(from, 0));
    c.lineTo(...at(tip - head * 0.8, 0));
    c.stroke();
    c.setLineDash([]);
    c.lineWidth = soft;
    c.beginPath();
    c.moveTo(...at(tip - soft / 2, 0));
    c.lineTo(...at(tip - head, wing));
    c.lineTo(...at(tip - head * 0.8, 0));
    c.lineTo(...at(tip - head, -wing));
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  };
}
