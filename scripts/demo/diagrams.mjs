/**
 * SVG sources for the demo notebook's diagrams.
 *
 * SVG is the import that keeps a hand-made layout: every rect, line and text
 * lands as an ordinary canvas shape the reader can move or restyle, and a
 * marker-end on a <line> becomes a real arrowhead. The Mermaid and PlantUML
 * imports lay out on their own, which suits a four-step chain and not much
 * more, so the richer drawings here are written as SVG.
 *
 * Colours come from the app's diagram tokens (src/diagram/tokens.ts). ACCENT
 * marks faults and nothing else, as it does in the app.
 */

const INK = '#14181a';
const MUTED = '#5c6467';
const TINT = '#eef1f0';
const RULE = '#c3cbc9';
const ACCENT = '#b4552d';
const PAPER = '#ffffff';
const OK = '#2f8f5b';
const WARN = '#c98a1b';

/** A marker-end that is not "none" is what makes a <line> an arrow; the marker itself is never drawn. */
const ARROW = '';

const svg = (w, h, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Inter, sans-serif">${ARROW}${body}</svg>`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function box(x, y, w, h, title, sub, { fill = TINT, stroke = INK, dash, weight = 600 } = {}) {
  const cx = x + w / 2;
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  const lines = sub
    ? `<text x="${cx}" y="${y + h / 2 - 3}" text-anchor="middle" font-size="14" font-weight="${weight}" fill="${INK}">${esc(title)}</text>` +
      `<text x="${cx}" y="${y + h / 2 + 15}" text-anchor="middle" font-size="11" fill="${MUTED}">${esc(sub)}</text>`
    : `<text x="${cx}" y="${y + h / 2 + 5}" text-anchor="middle" font-size="14" font-weight="${weight}" fill="${INK}">${esc(title)}</text>`;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="${fill}" stroke="${stroke}" stroke-width="1.5"${d}/>${lines}`;
}

const arrow = (x1, y1, x2, y2, { stroke = INK, dash } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="1.6"${dash ? ` stroke-dasharray="${dash}"` : ''} marker-end="url(#a)"/>`;

const label = (x, y, text, { anchor = 'middle', size = 11, fill = MUTED, weight = 400 } = {}) =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(text)}</text>`;

/** Architecture › Overview: workers in three regions, the engine, and what it feeds. */
export function systemOverview() {
  const zone = `<rect x="8" y="8" width="164" height="330" rx="10" fill="${PAPER}" stroke="${RULE}" stroke-width="1.5" stroke-dasharray="6 4"/>` +
    label(90, 30, 'CHECK WORKERS', { size: 10, weight: 600 });
  const regions = [['eu-west', 52], ['us-east', 140], ['ap-south', 228]]
    .map(([name, y]) => box(24, y, 132, 58, name, 'probe every 30 s'))
    .join('');
  const core = box(232, 150, 150, 60, 'Incident engine', 'opens and closes');
  const notifier = box(232, 30, 150, 60, 'Notifier', 'one per 5 min');
  const db = box(232, 272, 150, 60, 'Postgres', 'incidents, checks');
  const subs = box(442, 30, 140, 60, 'Subscribers', 'Slack and email', { fill: PAPER });
  const page = box(442, 272, 140, 60, 'Status page', 'static HTML', { fill: PAPER });
  const api = box(442, 150, 140, 60, 'Public API', 'planned, v0.2', { fill: PAPER, dash: '5 4', weight: 500 });
  const arrows =
    arrow(156, 81, 230, 168) + arrow(156, 169, 230, 180) + arrow(156, 257, 230, 192) +
    arrow(307, 150, 307, 92) + arrow(382, 60, 440, 60) +
    arrow(307, 210, 307, 270) + arrow(382, 302, 440, 302) +
    arrow(382, 288, 440, 200, { stroke: MUTED, dash: '5 4' });
  const notes =
    label(316, 124, 'changes', { size: 10, anchor: 'start' }) +
    label(316, 244, 'writes', { size: 10, anchor: 'start' }) +
    label(411, 318, 'rebuild', { size: 10 });
  return svg(592, 346, zone + regions + core + notifier + db + subs + page + api + arrows + notes);
}

/** Architecture › Check pipeline: from two failed probes to a message, and back. */
export function incidentSequence() {
  const cols = [['Worker', 62], ['Engine', 222], ['Notifier', 382], ['Subscriber', 522]];
  const heads = cols.map(([name, x]) => box(x - 52, 8, 104, 36, name)).join('');
  const lifelines = cols
    .map(([, x]) => `<line x1="${x}" y1="44" x2="${x}" y2="392" stroke="${RULE}" stroke-width="1.5" stroke-dasharray="4 4"/>`)
    .join('');
  const msg = (from, to, y, text, opts = {}) => {
    const [x1, x2] = [cols[from][1], cols[to][1]];
    const dir = x2 > x1 ? 1 : -1;
    return arrow(x1 + dir * 4, y, x2 - dir * 6, y, opts) + label((x1 + x2) / 2, y - 7, text, { fill: opts.stroke === ACCENT ? ACCENT : INK });
  };
  const step = (x, y, w, text) =>
    `<rect x="${x - w / 2}" y="${y}" width="${w}" height="26" rx="6" fill="${TINT}" stroke="${INK}" stroke-width="1.2"/>` +
    label(x, y + 17, text, { fill: INK, size: 11 });
  const body =
    msg(0, 1, 78, 'probe failed (eu-west)', { stroke: ACCENT }) +
    msg(0, 1, 112, 'failed again, 30 s later', { stroke: ACCENT }) +
    step(222, 128, 150, 'open incident') +
    msg(1, 2, 186, 'opened') +
    msg(2, 3, 214, 'Slack + email') +
    msg(0, 1, 262, '3 passes in a row') +
    step(222, 276, 150, 'resolve incident') +
    msg(1, 2, 334, 'resolved') +
    msg(2, 3, 362, 'all clear');
  return svg(592, 400, heads + lifelines + body);
}

/** Product brief: the public status page, as a wireframe a teammate can move around. */
export function statusPageWireframe() {
  const W = 560;
  const frame = `<rect x="0" y="0" width="${W}" height="452" rx="10" fill="${PAPER}" stroke="${RULE}" stroke-width="1.5"/>` +
    label(24, 34, 'Northwind status', { anchor: 'start', size: 17, weight: 700, fill: INK }) +
    `<rect x="440" y="16" width="100" height="28" rx="14" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/>` +
    label(490, 35, 'Subscribe', { size: 12, fill: INK, weight: 600 });
  const banner = `<rect x="24" y="60" width="${W - 48}" height="52" rx="8" fill="#fbf1de" stroke="${WARN}" stroke-width="1.5"/>` +
    label(44, 84, 'Webhooks are delayed', { anchor: 'start', size: 15, weight: 700, fill: INK }) +
    label(44, 102, 'Deliveries arrive up to 4 min late. Everything else is working.', { anchor: 'start', size: 11, fill: MUTED });
  const rows = [
    ['API', 'up', []],
    ['Dashboard', 'up', [31]],
    ['Webhooks', 'degraded', [12, 39]],
    ['Email delivery', 'up', []],
  ];
  const BARS = 40;
  const bw = 6;
  const gap = 2;
  const left = W - 24 - BARS * (bw + gap) + gap;
  let body = label(24, 140, 'Last 90 days', { anchor: 'start', size: 11, weight: 600, fill: MUTED }) +
    label(W - 24, 140, '99.97 % uptime', { anchor: 'end', size: 11, fill: MUTED });
  rows.forEach(([name, state, bad], r) => {
    const y = 156 + r * 42;
    body += label(24, y + 17, name, { anchor: 'start', size: 13, weight: 600, fill: INK });
    body += label(left - 12, y + 17, state === 'up' ? 'Operational' : 'Degraded', { anchor: 'end', size: 11, fill: state === 'up' ? OK : WARN });
    for (let i = 0; i < BARS; i++) {
      const last = state === 'degraded' && i === BARS - 1;
      const fill = last ? WARN : bad.includes(i) ? ACCENT : OK;
      body += `<rect x="${left + i * (bw + gap)}" y="${y + 2}" width="${bw}" height="22" rx="1.5" fill="${fill}"/>`;
    }
  });
  const update = `<line x1="24" y1="334" x2="${W - 24}" y2="334" stroke="${RULE}" stroke-width="1"/>` +
    label(24, 358, 'Incident updates', { anchor: 'start', size: 13, weight: 700, fill: INK }) +
    label(24, 382, 'Identified', { anchor: 'start', size: 11, weight: 700, fill: WARN }) +
    label(110, 382, 'A queue worker fell behind after a deploy. Rolling back now.', { anchor: 'start', size: 11, fill: INK }) +
    label(24, 404, 'Investigating', { anchor: 'start', size: 11, weight: 700, fill: MUTED }) +
    label(110, 404, 'Some webhook deliveries are late. Looking into it.', { anchor: 'start', size: 11, fill: INK }) +
    label(24, 432, 'Powered by Pulse', { anchor: 'start', size: 10, fill: MUTED });
  return svg(W, 452, frame + banner + body + update);
}

/** Incident review: webhook delivery delay (p95) over the incident, with the 60 s target. */
export function latencyChart() {
  const W = 560;
  const H = 260;
  const x0 = 48;
  const y0 = 216;
  const plotW = W - x0 - 16;
  const plotH = 180;
  // p95 delay in seconds, one point every 10 min from 13:00 to 16:00.
  const series = [4, 5, 4, 6, 5, 9, 38, 120, 210, 245, 232, 160, 70, 22, 8, 6, 5, 5, 4];
  const max = 270;
  const px = (i) => x0 + (i * plotW) / (series.length - 1);
  const py = (v) => y0 - (v * plotH) / max;
  let body = '';
  for (const v of [0, 60, 120, 180, 240]) {
    body += `<line x1="${x0}" y1="${py(v)}" x2="${x0 + plotW}" y2="${py(v)}" stroke="${v ? TINT : RULE}" stroke-width="1"/>`;
    body += label(x0 - 8, py(v) + 4, `${v} s`, { anchor: 'end', size: 10 });
  }
  ['13:00', '14:00', '15:00', '16:00'].forEach((t, i) => { body += label(px(i * 6), y0 + 18, t, { size: 10 }); });
  body += `<line x1="${x0}" y1="${py(60)}" x2="${x0 + plotW}" y2="${py(60)}" stroke="${ACCENT}" stroke-width="1.4" stroke-dasharray="6 4"/>`;
  body += label(x0 + plotW, py(60) - 6, 'target 60 s', { anchor: 'end', size: 10, fill: ACCENT });
  body += `<polyline points="${series.map((v, i) => `${px(i).toFixed(1)},${py(v).toFixed(1)}`).join(' ')}" fill="none" stroke="${INK}" stroke-width="2.2"/>`;
  series.forEach((v, i) => {
    body += `<circle cx="${px(i).toFixed(1)}" cy="${py(v).toFixed(1)}" r="3" fill="${v > 60 ? ACCENT : INK}"/>`;
  });
  const mark = (i, text) =>
    `<line x1="${px(i)}" y1="${y0}" x2="${px(i)}" y2="${py(max)}" stroke="${MUTED}" stroke-width="1" stroke-dasharray="2 3"/>` +
    label(px(i) + 4, py(max) + 10, text, { anchor: 'start', size: 10 });
  body += mark(5, 'deploy');
  body += mark(11, 'rollback');
  return svg(W, H, label(x0, 14, 'Webhook delivery delay, p95', { anchor: 'start', size: 12, weight: 700, fill: INK }) + body);
}

/** Incident review › how an incident moves. A back edge says a fix did not hold. */
export function incidentStates() {
  const names = ['Investigating', 'Identified', 'Monitoring', 'Resolved'];
  const w = 118;
  const gap = 32;
  let body = '';
  names.forEach((n, i) => {
    const x = 8 + i * (w + gap);
    body += box(x, 20, w, 46, n, null, { fill: i === 3 ? PAPER : TINT });
    if (i < 3) body += arrow(x + w, 43, x + w + gap - 2, 43);
  });
  // Monitoring back to Investigating, under the row.
  const from = 8 + 2 * (w + gap) + w / 2;
  const to = 8 + w / 2;
  body += `<polyline points="${from},66 ${from},100 ${to},100" fill="none" stroke="${ACCENT}" stroke-width="1.6"/>`;
  body += arrow(to, 100, to, 70, { stroke: ACCENT });
  body += label((from + to) / 2, 116, 'fix did not hold: back to investigating', { fill: ACCENT, size: 11 });
  return svg(8 + 4 * w + 3 * gap + 8, 126, body);
}
