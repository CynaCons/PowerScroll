/** The demo notebook's open-canvas page and its ink. Pure data, no app needed. */

const FONT = 'Inter, system-ui, sans-serif';
const INK = '#14181a';
const TINT = '#eef1f0';
const BLUE = '#2563eb';

const text = (id, x, y, width, height, markdown, fontSize = 16, fill = INK) => ({
  id, type: 'text', x, y, width, height, layer: 3,
  data: { text: markdown, fontSize, fontFamily: FONT, fontStyle: 'normal', fill },
});

const shape = (id, shapeType, x, y, width, height, label, style = {}) => ({
  id, type: 'shape', x, y, width, height, layer: 3,
  data: {
    shapeType, fill: TINT, stroke: INK, strokeWidth: 1.6, strokeDash: [], cornerRadius: shapeType === 'rect' ? 8 : undefined,
    label: { text: label, fontSize: 15 }, ...style,
  },
});

/** Arrow from one side of a shape to another; [fx, fy] are fractions of each box. */
function arrow(id, from, fromPoint, to, toPoint) {
  const sx = from.x + from.width * fromPoint[0];
  const sy = from.y + from.height * fromPoint[1];
  const ex = to.x + to.width * toPoint[0];
  const ey = to.y + to.height * toPoint[1];
  for (const node of [from, to]) (node.boundElements ??= []).push({ id, type: 'arrow' });
  return {
    id, type: 'shape', x: sx, y: sy, width: ex - sx, height: ey - sy, layer: 3,
    data: {
      shapeType: 'arrow', fill: 'transparent', stroke: INK, strokeWidth: 2, strokeDash: [],
      startBinding: { elementId: from.id, fixedPoint: fromPoint },
      endBinding: { elementId: to.id, fixedPoint: toPoint },
    },
  };
}

// A deterministic wobble so the ink looks drawn by hand and the file stays stable.
function wobble(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s / 2147483647) - 0.5;
  };
}

/** A hand-drawn loop that overshoots its start, the way a pen circles something. */
function loop(id, cx, cy, rx, ry, color, seed) {
  const rnd = wobble(seed);
  const points = [];
  const pressures = [];
  const steps = 64;
  const turn = Math.PI * 2.15;
  const start = -Math.PI * 0.6;
  for (let i = 0; i <= steps; i++) {
    const t = start + (turn * i) / steps;
    const grow = 1 + (i / steps) * 0.06;
    points.push(+(cx + Math.cos(t) * rx * grow + rnd() * 3).toFixed(1), +(cy + Math.sin(t) * ry * grow + rnd() * 3).toFixed(1));
    pressures.push(+(0.45 + 0.35 * Math.sin((Math.PI * i) / steps)).toFixed(2));
  }
  return { id, points, pressures, color, strokeWidth: 3 };
}

/** A short hand-drawn arrow: a gentle curve and two barbs. */
function scribbleArrow(id, x1, y1, x2, y2, color, seed) {
  const rnd = wobble(seed);
  const points = [];
  const steps = 24;
  const bend = 30;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const nx = -(y2 - y1);
    const ny = x2 - x1;
    const len = Math.hypot(nx, ny);
    const b = Math.sin(Math.PI * t) * bend;
    points.push(+(x1 + (x2 - x1) * t + (nx / len) * b + rnd() * 2).toFixed(1), +(y1 + (y2 - y1) * t + (ny / len) * b + rnd() * 2).toFixed(1));
  }
  const angle = Math.atan2(y2 - points[points.length - 3], x2 - points[points.length - 4]);
  const barb = (a) => [x2, y2, +(x2 - Math.cos(angle + a) * 16).toFixed(1), +(y2 - Math.sin(angle + a) * 16).toFixed(1)];
  return [
    { id, points, color, strokeWidth: 3 },
    { id: `${id}-b1`, points: barb(0.5), color, strokeWidth: 3 },
    { id: `${id}-b2`, points: barb(-0.5), color, strokeWidth: 3 },
  ];
}

export function whiteboard() {
  const signup = shape('wb-signup', 'circle', 100, 250, 150, 150, 'Sign up');
  const url = shape('wb-url', 'rect', 340, 285, 200, 80, 'Add a URL to check');
  const probe = shape('wb-probe', 'diamond', 630, 255, 200, 140, 'First probe passes?');
  const share = shape('wb-share', 'rect', 930, 285, 210, 80, 'Share the status page', { fill: '#dbeafe', stroke: BLUE, strokeWidth: 2 });
  const tips = shape('wb-tips', 'rect', 630, 490, 200, 76, 'Show how to fix it');

  const sticky = (id, x, y, label) => shape(id, 'rect', x, y, 220, 120, label, { fill: '#fef3c7', stroke: '#92400e', strokeWidth: 1, cornerRadius: 4 });

  const nodes = [
    text('wb-title', 100, 70, 760, 110, '# Onboarding sketch\n\nWhat a new team sees in its first ten minutes. Shapes, arrows and pen ink, all editable: drag a shape and its arrows follow.'),
    signup, url, probe, share, tips,
    arrow('wb-a1', signup, [1, 0.5], url, [0, 0.5]),
    arrow('wb-a2', url, [1, 0.5], probe, [0, 0.5]),
    arrow('wb-a3', probe, [1, 0.5], share, [0, 0.5]),
    arrow('wb-a4', probe, [0.5, 1], tips, [0.5, 0]),
    text('wb-yes', 858, 296, 50, 24, 'yes', 13, '#5c6467'),
    text('wb-no', 744, 420, 40, 24, 'no', 13, '#5c6467'),
    sticky('wb-s1', 100, 650, 'Prefill the URL from the sign-up email domain'),
    sticky('wb-s2', 350, 650, 'Run the first probe while they watch'),
    sticky('wb-s3', 600, 650, 'Skip email confirmation until the first incident?'),
    text('wb-moment', 1010, 470, 260, 60, '**the moment that matters**\nfirst green check, shared', 16, BLUE),
    text('wb-ideas', 100, 610, 300, 28, '**Ideas from Wednesday**', 15, '#5c6467'),
  ];
  // Ink: circle the share step, an arrow from the handwritten note to it.
  const strokes = [
    loop('wb-ink-loop', 1035, 325, 140, 62, BLUE, 7),
    ...scribbleArrow('wb-ink-arrow', 1060, 465, 1060, 395, BLUE, 11),
  ];
  return { nodes, strokes };
}

/** Ink for the Architecture page: a loop around the open question's heading. */
export function decisionsInk(block) {
  if (!block) return [];
  return [loop('arch-ink-loop', block.x + 78, block.y + 16, 96, 19, BLUE, 5)];
}

/** Ink: a loop around a heading at the top of a text block, sized to its text. */
export function circleHeading(id, block, width, seed = 3) {
  if (!block) return [];
  return [loop(id, block.x + width / 2 + 2, block.y + 16, width / 2 + 16, 19, BLUE, seed)];
}

/** Ink: a hand-drawn tick to the left of a text block's first line. */
export function tick(id, block, seed = 5) {
  if (!block) return [];
  const rnd = wobble(seed);
  const x = block.x - 30;
  const y = block.y + 14;
  const points = [x, y, x + 6, y + 8, x + 9, y + 12, x + 15, y + 1, x + 22, y - 10].map((v) => +(v + rnd() * 1.5).toFixed(1));
  return [{ id, points, color: BLUE, strokeWidth: 3 }];
}
