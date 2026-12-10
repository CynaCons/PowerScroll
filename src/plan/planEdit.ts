/**
 * Line-based editing of a PLAN.md, for the plan page's in-place editor (REQ-PLAN-010..013).
 *
 * The same operations as powerplan's `edit_rows` (powerplan/editing.py) on the same flat
 * rows (tasks depth 0, subtasks depth 1, in file order, numbered from 0), but applied to the
 * file's lines: only the lines an operation touches change, so a hand-written plan is never
 * reformatted. The model handed to the editor has powerplan's `get_plan` shape.
 */

export type RowOp =
  | { op: 'tick'; version: string; row: number; done?: boolean; expect?: string; agent?: string }
  | { op: 'text'; version: string; row: number; text: string; expect?: string }
  | { op: 'insert'; version: string; after: number; text: string; depth?: number; done?: boolean; agent?: string; after_expect?: string }
  | { op: 'delete' | 'indent' | 'outdent'; version: string; row: number; expect?: string }
  | { op: 'move'; version: string; row: number; dir: number; expect?: string }
  | { op: 'goal' | 'iteration_title'; version: string; text: string }
  | { op: 'major_title'; major: string; text: string }
  | { op: 'plan_title'; text: string }
  | { op: 'plan_agent'; agent: string | null };

export interface ModelRow { depth: 0 | 1; text: string; done: boolean; agent: string | null }
export interface ModelIteration {
  version: string; title: string; wp: string | null; status: string | null; goal: string | null;
  complete: boolean; current: boolean; done: number; total: number; rows: ModelRow[];
}
export interface ModelUnit { version: string; title: string; iterations: ModelIteration[] }
export interface PlanModel {
  title: string; goal: string | null; agent: string | null; version: string; current: string | null;
  units: ModelUnit[]; backlog: string[]; editable: boolean;
}

interface Row { line: number; depth: 0 | 1; indent: string; bullet: string; done: boolean; text: string; agent: string | null }
interface It {
  version: string; header: number; prefix: string; core: string; suffix: string; title: string; wp: string | null;
  status: string | null; goalLine: number | null; goal: string | null; rows: Row[]; end: number; major: string | null;
}
interface Major { version: string; header: number; prefix: string; title: string; its: It[] }
interface Doc {
  lines: string[]; eol: string; trailingNewline: boolean;
  titleLine: number | null; title: string; goalLine: number | null; goal: string | null;
  agentLine: number | null; agent: string | null; firstSection: number;
  majors: Major[]; its: It[]; backlog: string[];
}

export const AGENT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const RE_TITLE = /^#\s+(.+?)\s*$/;
const RE_MAJOR = /^(##\s+(v?\d+\.\d+)\s*[-—–]\s*)(.+?)\s*$/;
const RE_ITERATION = /^(###\s+(v?\d+\.\d+\.\d+)\s*[-—–]\s*)(.+?)\s*$/;
const RE_BACKLOG = /^#{1,3}\s+(?:Future\s*\(\s*Backlog\s*\)|Backlog\b)/i;
const RE_TASK = /^([-*])\s+\[([ xX])\](?:\s+(.*))?$/;
const RE_SUB = /^([ \t]+)([-*])\s+\[([ xX])\](?:\s+(.*))?$/;
const RE_BULLET = /^[-*]\s+(?!\[[ xX]\])(.*)$/;
const RE_GOAL = /^\*\*Goal:\*\*\s*(.*)$/i;
const RE_AGENT_LINE = /^\*\*Agent:\*\*\s*(.*)$/i;
const RE_AGENT_TAG = /\s*\[agent:\s*([^\]]+)\]\s*$/i;
const RE_WP = /^\[([A-Za-z0-9][A-Za-z0-9._-]*)\]\s*(.*)$/;
const STATUS_HINT = /^(COMPLETE|CLOSED|DONE|ACTIVE|IN PROGRESS|NEXT|WIP|BLOCKED|FAILED|REOPEN(?:ED)?|DRASTIC|CURRENT)\b/i;
const RE_DATE = /^\d{4}-\d\d-\d\d$/;

const norm = (v: string) => (v.startsWith('v') ? v : `v${v}`);

/** A short, stable fingerprint of the text: the plan's version (cyrb53, 16 hex). */
export function planVersion(text: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

function splitAgent(raw: string): [string, string | null] {
  const m = RE_AGENT_TAG.exec(raw);
  return m ? [raw.slice(0, m.index).trim(), m[1].trim()] : [raw.trim(), null];
}

/** "[WP] Title (2026-12-08) (ACTIVE)" -> core "[WP] Title", suffix " (2026-12-08) (ACTIVE)". */
function splitSuffix(raw: string): { core: string; suffix: string; status: string | null } {
  let core = raw, suffix = '', status: string | null = null;
  for (;;) {
    const m = /\s*\(([^()]*)\)\s*$/.exec(core);
    if (!m) break;
    const inner = m[1].trim();
    if (STATUS_HINT.test(inner)) { if (!status) status = inner; } else if (!RE_DATE.test(inner)) break;
    suffix = core.slice(m.index) + suffix;
    core = core.slice(0, m.index);
  }
  return { core: core.trim(), suffix, status };
}

function isComplete(status: string | null, done: number, total: number): boolean {
  const upper = (status ?? '').toUpperCase();
  if (upper) {
    if (/FAILED|REOPEN|BLOCKED/.test(upper)) return false;
    if (/COMPLETE|CLOSED|DONE/.test(upper)) return !(total > 0 && done < total);
    if (/ACTIVE|IN PROGRESS|NEXT|WIP/.test(upper)) return false;
  }
  return total > 0 ? done === total : false;
}

function parse(text: string): Doc {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const trailingNewline = /\r?\n$/.test(text);
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n');
  const doc: Doc = {
    lines, eol, trailingNewline, titleLine: null, title: '', goalLine: null, goal: null, agentLine: null, agent: null,
    firstSection: lines.length, majors: [], its: [], backlog: [],
  };
  let major: Major | null = null;
  let it: It | null = null;
  let inBacklog = false;
  let lastRowLine = -2;
  const close = (at: number) => { if (it) { it.end = at; it = null; } };

  lines.forEach((line, i) => {
    if (doc.titleLine === null && doc.firstSection === lines.length) {
      const t = RE_TITLE.exec(line);
      if (t && !line.startsWith('##')) { doc.titleLine = i; doc.title = t[1].trim(); return; }
    }
    const mj = RE_MAJOR.exec(line);
    if (mj) {
      close(i); inBacklog = false; doc.firstSection = Math.min(doc.firstSection, i);
      major = { version: norm(mj[2]), header: i, prefix: mj[1], title: mj[3].trim(), its: [] };
      doc.majors.push(major);
      return;
    }
    const im = RE_ITERATION.exec(line);
    if (im) {
      close(i); inBacklog = false; doc.firstSection = Math.min(doc.firstSection, i);
      const { core, suffix, status } = splitSuffix(im[3]);
      const wp = RE_WP.exec(core);
      it = {
        version: norm(im[2]), header: i, prefix: im[1], core, suffix, status,
        title: wp ? wp[2] : core, wp: wp ? wp[1] : null, goalLine: null, goal: null, rows: [], end: lines.length,
        major: major ? major.version : null,
      };
      if (major) major.its.push(it);
      doc.its.push(it);
      return;
    }
    if (RE_BACKLOG.test(line) || line.startsWith('## ') || (line.startsWith('# ') && i !== doc.titleLine)) {
      close(i); major = null; inBacklog = RE_BACKLOG.test(line); doc.firstSection = Math.min(doc.firstSection, i);
      return;
    }
    if (it) {
      const task = RE_TASK.exec(line);
      if (task) {
        const [t, agent] = splitAgent(task[3] ?? '');
        it.rows.push({ line: i, depth: 0, indent: '', bullet: task[1], done: task[2].toLowerCase() === 'x', text: t, agent });
        lastRowLine = i;
        return;
      }
      const sub = RE_SUB.exec(line);
      if (sub && lastRowLine === i - 1 && it.rows.length) {
        const [t, agent] = splitAgent(sub[4] ?? '');
        it.rows.push({ line: i, depth: 1, indent: sub[1], bullet: sub[2], done: sub[3].toLowerCase() === 'x', text: t, agent });
        lastRowLine = i;
        return;
      }
      const goal = RE_GOAL.exec(line);
      if (goal && it.goalLine === null) { it.goalLine = i; it.goal = goal[1].trim(); }
      return;
    }
    if (inBacklog) {
      const b = RE_BULLET.exec(line) ?? RE_TASK.exec(line);
      if (b) doc.backlog.push(((b.length > 2 ? b[3] : b[1]) ?? '').trim());
      return;
    }
    if (i < doc.firstSection) {
      const g = RE_GOAL.exec(line);
      if (g && doc.goalLine === null) { doc.goalLine = i; doc.goal = g[1].trim(); return; }
      const a = RE_AGENT_LINE.exec(line);
      if (a && doc.agentLine === null) { doc.agentLine = i; doc.agent = a[1].trim() || null; }
    }
  });
  close(lines.length);
  return doc;
}

function serialize(doc: Doc, lines: string[]): string {
  return lines.join(doc.eol) + (doc.trailingNewline ? doc.eol : '');
}

const done = (it: It) => it.rows.filter((r) => !r.depth && r.done).length;
const total = (it: It) => it.rows.filter((r) => !r.depth).length;

function currentOf(doc: Doc): It | null {
  const its = doc.its;
  if (!its.length) return null;
  const complete = (it: It) => isComplete(it.status, done(it), total(it));
  const marked = its.filter((it) => /\bcurrent\b/i.test(`${it.status ?? ''} ${it.title}`));
  if (marked.length) return marked.find((it) => !complete(it)) ?? marked[marked.length - 1];
  return its.find((it) => !complete(it) && it.rows.some((r) => !r.depth && !r.done))
    ?? its.find((it) => !complete(it)) ?? its[its.length - 1];
}

/** The plan as the editor's JSON model (powerplan's get_plan shape). */
export function planModel(text: string): PlanModel {
  const doc = parse(text);
  const cur = currentOf(doc);
  const itModel = (it: It): ModelIteration => ({
    version: it.version, title: it.title, wp: it.wp, status: it.status, goal: it.goal,
    complete: isComplete(it.status, done(it), total(it)), current: it === cur, done: done(it), total: total(it),
    rows: it.rows.map((r) => ({ depth: r.depth, text: r.text, done: r.done, agent: r.agent })),
  });
  const units: ModelUnit[] = [];
  const loose = doc.its.filter((it) => !it.major);
  if (loose.length) units.push({ version: '', title: 'Iterations', iterations: loose.map(itModel) });
  doc.majors.filter((m) => m.its.length).forEach((m) => units.push({ version: m.version, title: m.title, iterations: m.its.map(itModel) }));
  return {
    title: doc.title, goal: doc.goal, agent: doc.agent, version: planVersion(text), current: cur ? cur.version : null,
    units, backlog: doc.backlog, editable: doc.its.length > 0,
  };
}

function rowLine(r: { indent: string; bullet: string; done: boolean; text: string; agent: string | null }): string {
  return `${r.indent}${r.bullet} [${r.done ? 'x' : ' '}]${r.text || r.agent ? ' ' : ''}${r.text}${r.agent ? `${r.text ? ' ' : ''}[agent: ${r.agent}]` : ''}`;
}

function oneLine(text: unknown, what = 'text'): string {
  const s = String(text ?? '');
  if (/[\r\n]/.test(s)) throw new Error(`${what} must be a single line`);
  return s;
}

function findIt(doc: Doc, version: string): It {
  const v = norm(String(version ?? '').trim());
  const it = doc.its.find((x) => x.version === v);
  if (!it) throw new Error(`Iteration not found: ${version}`);
  return it;
}

function rowIndex(it: It, row: unknown, expect: unknown): number {
  const i = Number(row);
  if (!Number.isInteger(i)) throw new Error('row must be an integer row number');
  if (expect != null) {
    const want = splitAgent(String(expect))[0];
    if (it.rows[i] && it.rows[i].text === want) return i;
    const hits = it.rows.map((r, j) => (r.text === want ? j : -1)).filter((j) => j >= 0);
    if (hits.length === 1) return hits[0];
    throw new Error(`row ${i} changed: plan has ${JSON.stringify(it.rows[i]?.text ?? null)}, expected ${JSON.stringify(expect)}`);
  }
  if (i < 0 || i >= it.rows.length) throw new Error(`row ${i} out of range (0..${it.rows.length - 1})`);
  return i;
}

function subIndent(it: It): string {
  return it.rows.find((r) => r.depth)?.indent ?? '  ';
}

/** Lines after a row that belong to it: attached prose up to a blank line, row or header. */
function rowEnd(doc: Doc, it: It, i: number): number {
  let k = it.rows[i].line + 1;
  const next = it.rows[i + 1]?.line ?? it.end;
  while (k < next && doc.lines[k].trim() && !doc.lines[k].startsWith('#')) k++;
  return k;
}

function applyOne(text: string, op: RowOp): string {
  const doc = parse(text);
  const L = doc.lines.slice();
  const put = () => serialize(doc, L);
  switch (op.op) {
    case 'tick': {
      const it = findIt(doc, op.version); const r = it.rows[rowIndex(it, op.row, op.expect)];
      const agent = op.agent ? checkAgent(op.agent) : r.agent;
      L[r.line] = rowLine({ ...r, done: op.done != null ? !!op.done : !r.done, agent });
      return put();
    }
    case 'text': {
      const it = findIt(doc, op.version); const r = it.rows[rowIndex(it, op.row, op.expect)];
      L[r.line] = rowLine({ ...r, text: splitAgent(oneLine(op.text))[0] });
      return put();
    }
    case 'insert': {
      const it = findIt(doc, op.version);
      let at = op.after == null ? -1 : Number(op.after);
      if (at >= 0 && op.after_expect != null) at = rowIndex(it, at, op.after_expect);
      if (!Number.isInteger(at) || at < -1 || at >= it.rows.length) throw new Error(`after ${op.after} out of range (-1..${it.rows.length - 1})`);
      const depth = at === -1 ? 0 : op.depth ? 1 : 0;
      const bullet = it.rows[0]?.bullet ?? '-';
      const line = rowLine({ indent: depth ? subIndent(it) : '', bullet, done: !!op.done, text: oneLine(op.text), agent: op.agent ? checkAgent(op.agent) : null });
      let pos: number;
      if (at >= 0) pos = rowEnd(doc, it, at);
      else if (it.rows.length) pos = it.rows[0].line;
      else pos = (it.goalLine ?? it.header) + 1;
      L.splice(pos, 0, line);
      if (at === -1 && it.rows[0]?.depth === 1) { /* cannot happen: first row is always a task */ }
      return put();
    }
    case 'delete': {
      const it = findIt(doc, op.version); const i = rowIndex(it, op.row, op.expect);
      const r = it.rows[i];
      L.splice(r.line, 1);
      // A subtask left at the top of the list becomes a task (line-based, like powerplan).
      if (i === 0 && it.rows[1]?.depth === 1) {
        const n = it.rows[1];
        L[n.line - 1] = rowLine({ ...n, indent: '', depth: 0 } as Row);
      }
      return put();
    }
    case 'indent': {
      const it = findIt(doc, op.version); const i = rowIndex(it, op.row, op.expect);
      if (i === 0) throw new Error('the first row cannot become a subtask');
      const r = it.rows[i];
      if (r.depth) return text;
      // Prose between this row and the one above would stop it being a subtask.
      if (it.rows[i - 1].line !== r.line - 1) throw new Error('only a row right under another row can become a subtask');
      L[r.line] = rowLine({ ...r, indent: subIndent(it) });
      return put();
    }
    case 'outdent': {
      const it = findIt(doc, op.version); const r = it.rows[rowIndex(it, op.row, op.expect)];
      if (!r.depth) return text;
      L[r.line] = rowLine({ ...r, indent: '' });
      return put();
    }
    case 'move': {
      const it = findIt(doc, op.version); const i = rowIndex(it, op.row, op.expect);
      const R = it.rows, r = R[i], up = Number(op.dir) < 0;
      if (r.depth) {
        const j = up ? i - 1 : i + 1;
        if (!R[j] || !R[j].depth) return text;
        [L[r.line], L[R[j].line]] = [L[R[j].line], L[r.line]];
        return put();
      }
      const blockEnd = (k: number) => { let e = k + 1; while (R[e] && R[e].depth) e++; return e; };
      const span = (k: number) => [R[k].line, rowEnd(doc, it, blockEnd(k) - 1)];
      let a: number, b: number;
      if (up) { let j = i - 1; while (j >= 0 && R[j].depth) j--; if (j < 0) return text; a = j; b = i; }
      else { const e = blockEnd(i); if (e >= R.length) return text; a = i; b = e; }
      const [s1, e1] = span(a), [s2, e2] = span(b);
      const first = L.slice(s1, e1), between = L.slice(e1, s2), second = L.slice(s2, e2);
      L.splice(s1, e2 - s1, ...second, ...between, ...first);
      return put();
    }
    case 'goal': {
      const it = findIt(doc, op.version); const g = oneLine(op.text, 'goal').trim();
      if (it.goalLine !== null) { if (g) L[it.goalLine] = `**Goal:** ${g}`; else L.splice(it.goalLine, 1); }
      else if (g) L.splice(it.header + 1, 0, `**Goal:** ${g}`);
      return put();
    }
    case 'iteration_title': {
      const it = findIt(doc, op.version); const t = oneLine(op.text, 'title').trim();
      if (!t) throw new Error('title is empty');
      L[it.header] = `${it.prefix}${t}${it.suffix}`;
      return put();
    }
    case 'major_title': {
      const m = doc.majors.find((x) => x.version === norm(String(op.major ?? '')));
      if (!m) throw new Error(`Major not found: ${op.major}`);
      const t = oneLine(op.text, 'title').trim();
      if (!t) throw new Error('title is empty');
      L[m.header] = `${m.prefix}${t}`;
      return put();
    }
    case 'plan_title': {
      const t = oneLine(op.text, 'title').trim();
      if (!t) throw new Error('title is empty');
      if (doc.titleLine !== null) L[doc.titleLine] = `# ${t}`;
      else L.splice(0, 0, `# ${t}`, '');
      return put();
    }
    case 'plan_agent': {
      const name = op.agent ? checkAgent(op.agent) : '';
      if (doc.agentLine !== null) { if (name) L[doc.agentLine] = `**Agent:** ${name}`; else L.splice(doc.agentLine, 1); }
      else if (name) {
        const after = doc.goalLine ?? doc.titleLine;
        if (after !== null) L.splice(after + 1, 0, `**Agent:** ${name}`);
        else L.splice(0, 0, `**Agent:** ${name}`, '');
      }
      return put();
    }
  }
  throw new Error(`unknown op ${(op as { op: string }).op}`);
}

export function checkAgent(name: string): string {
  const n = String(name ?? '').trim();
  if (!AGENT_NAME.test(n)) throw new Error(`agent name ${JSON.stringify(n)}: letters, digits, dots, dashes and underscores only`);
  return n;
}

/** Apply editor ops in order; any failure throws and nothing is returned (all or nothing). */
export function applyOps(text: string, ops: RowOp[]): string {
  if (!Array.isArray(ops)) throw new Error('ops must be a list');
  if (ops.length > 100) throw new Error('at most 100 ops per call');
  if (!parse(text).its.length) throw new Error('this file has no vX.Y.Z iterations: it opens read-only');
  let out = text;
  ops.forEach((op, n) => {
    try { out = applyOne(out, op); } catch (e) { throw new Error(`ops[${n}] (${op?.op}): ${(e as Error).message}`); }
  });
  return out;
}

/** The task rows of one iteration, 1-based like powerplan's task index, for board links. */
export function iterationTasks(text: string, version: string): Array<{ index: number; text: string; done: boolean; agent: string | null; subtasks: Array<{ text: string; done: boolean }> }> {
  const doc = parse(text);
  const it = doc.its.find((x) => x.version === norm(version));
  if (!it) return [];
  const out: Array<{ index: number; text: string; done: boolean; agent: string | null; subtasks: Array<{ text: string; done: boolean }> }> = [];
  for (const r of it.rows) {
    if (!r.depth) out.push({ index: out.length + 1, text: r.text, done: r.done, agent: r.agent, subtasks: [] });
    else if (out.length) out[out.length - 1].subtasks.push({ text: r.text, done: r.done });
  }
  return out;
}
