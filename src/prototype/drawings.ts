/** Ready-made drawings for the live drawing prototype. They go through the same bridge commands an agent uses. */
export const LANES = `|Sensor|
start
:Take a reading;
|Gateway|
:Check the reading;
if (Odd?) then (yes)
|Operator|
:Get an alert;
else (no)
|Gateway|
:Store it;
endif
|Dashboard|
:Update the chart;
stop`;

const box = (id: string, x: number, y: number, label: string, color = 'ink', extra = {}) =>
  ({ kind: 'rect', id, x, y, w: 150, h: 60, label, color, ...extra });

export const SYSTEM = [
  { kind: 'text', x: 0, y: 0, text: 'Photo sharing app', size: 22, bold: true },
  box('phone', 0, 160, 'Phone app', 'blue'),
  box('web', 0, 300, 'Website', 'blue'),
  box('api', 270, 230, 'API'),
  { kind: 'arrow', from: 'phone', to: 'api' },
  { kind: 'arrow', from: 'web', to: 'api' },
  { kind: 'diamond', id: 'check', x: 520, y: 205, w: 170, h: 110, label: 'Is it a photo?', color: 'amber' },
  { kind: 'arrow', from: 'api', to: 'check', label: 'upload' },
  box('resize', 790, 130, 'Resize', 'green'),
  box('reject', 790, 330, 'Reject', 'red'),
  { kind: 'arrow', from: 'check', to: 'resize', label: 'yes' },
  { kind: 'arrow', from: 'check', to: 'reject', label: 'no' },
  { kind: 'circle', id: 'store', x: 1040, y: 105, w: 130, h: 110, label: 'Storage', color: 'violet' },
  { kind: 'arrow', from: 'resize', to: 'store' },
];

/** Loop drawn by hand round a box, overshooting its own start a little. */
function loop(cx: number, cy: number, rx: number, ry: number): number[][] {
  return Array.from({ length: 46 }, (_, i) => {
    const a = -2.2 + (i / 45) * Math.PI * 2.12;
    const wobble = 1 + 0.035 * Math.sin(a * 2.3) + i * 0.0012;
    return [Math.round(cx + Math.cos(a) * rx * wobble), Math.round(cy + Math.sin(a) * ry * wobble)];
  });
}

/** Drawn into SYSTEM: marks the slow part, by hand. */
export const NOTES = [
  { kind: 'ink', points: loop(865, 160, 108, 56), color: 'red', width: 3 },
  { kind: 'ink', points: [[868, 98], [866, 80], [870, 62], [880, 46]], color: 'red', width: 3 },
  { kind: 'text', x: 800, y: 8, text: 'Slowest step', size: 16, bold: true, color: 'red' },
  box('queue', 790, 430, 'Queue', 'green', { dashed: true }),
  { kind: 'arrow', from: 'api', to: 'queue', label: 'later', dashed: true },
];
