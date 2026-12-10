/* Vendored from powerplan (powerplan/web/editor.js, v0.14.0): the PowerPlan editor.
   Keep in sync with https://github.com/CynaCons/powerplan; do not edit here. */
/* PowerPlan editor: edits a plan in place, like PowerScroll's text editor.
   The page never writes the file itself: every change is an edit_rows op sent
   to powerplan with the version the page last saw. A 409 means someone else
   (an agent, another window) wrote in between: the page retries once, and the
   server follows each row by its text; if that fails it reloads and says so.

   PowerPlanEditor.mount(root, { transport, mode: 'standalone' | 'embedded' })
   transport: { state(), plan(id), version(id), edit(id, base, ops, tidy), open(path, agent), close(id) }

   Optional, for a host that has an Agent Board (PowerScroll):
   links(version) -> { [taskIndex 1-based]: { card, column, assignee } }   board chips on task rows
   kickoff: { boards() -> [{ id, title }], run({ version, boardId }) -> { board, created, cards, spawn } }
*/
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const strip = (s) => String(s || '').replace(/\*\*(.+?)\*\*/g, '$1').replace(/`([^`]+)`/g, '$1');
  const AGENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
  const needs = (r) => /^Owner (request|report)/i.test(r.text) && !r.done;
  const pct = (d, t) => (t ? Math.round((d / t) * 100) : 0);
  const bar = (p, w) => '<div class="pp-bar"' + (w ? ' style="width:' + w + 'px"' : '') + '><i style="width:' + p + '%"></i></div>';
  const hl = (text, q) => {
    if (!q) return esc(text);
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    return i < 0 ? esc(text) : esc(text.slice(0, i)) + '<mark>' + esc(text.slice(i, i + q.length)) + '</mark>' + esc(text.slice(i + q.length));
  };
  const ago = (t) => {
    if (!t) return '';
    const s = Date.now() / 1000 - t;
    if (s < 60) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    return Math.round(s / 86400) + ' days ago';
  };
  const clone = (x) => JSON.parse(JSON.stringify(x));

  /* ---------------------------------------------------------------------
     Local mirror of powerplan's row ops (editing.py), for instant feedback.
     The server's answer always wins once the queue is empty.
     --------------------------------------------------------------------- */
  function applyLocal(it, op) {
    const R = it.rows;
    const idx = () => {
      let i = op.row;
      if (op.expect != null && (!R[i] || R[i].text !== op.expect)) {
        const hits = R.map((r, j) => (r.text === op.expect ? j : -1)).filter((j) => j >= 0);
        if (hits.length === 1) i = hits[0];
      }
      if (!R[i]) throw new Error('row ' + op.row + ' is gone');
      return i;
    };
    switch (op.op) {
      case 'insert': {
        const at = op.after == null ? -1 : op.after;
        const depth = at === -1 ? 0 : op.depth ? 1 : 0;
        R.splice(at + 1, 0, { depth, text: op.text || '', done: !!op.done, agent: op.agent || null });
        if (R[0]) R[0].depth = 0;
        return at + 1;
      }
      case 'tick': { const i = idx(); R[i].done = op.done != null ? !!op.done : !R[i].done; return i; }
      case 'text': { const i = idx(); R[i].text = op.text; return i; }
      case 'delete': { const i = idx(); R.splice(i, 1); if (R[0]) R[0].depth = 0; return Math.max(0, i - 1); }
      case 'indent': { const i = idx(); if (i > 0) R[i].depth = 1; return i; }
      case 'outdent': { const i = idx(); R[i].depth = 0; return i; }
      case 'move': {
        const i = idx(), step = op.dir < 0 ? -1 : 1;
        if (R[i].depth === 0) {
          let end = i + 1; while (end < R.length && R[end].depth) end++;
          const block = R.slice(i, end);
          if (step < 0) {
            let j = i - 1; while (j >= 0 && R[j].depth) j--;
            if (j < 0) return i;
            R.splice(j, end - j, ...block, ...R.slice(j, i)); return j;
          }
          if (end >= R.length) return i;
          let k = end + 1; while (k < R.length && R[k].depth) k++;
          const mid = R.slice(end, k);
          R.splice(i, k - i, ...mid, ...block); return i + mid.length;
        }
        const j = i + step;
        if (j < 0 || j >= R.length || !R[j].depth) return i;
        [R[i], R[j]] = [R[j], R[i]]; return j;
      }
    }
    return 0;
  }
  function tallyIt(it) {
    const tops = it.rows.filter((r) => !r.depth);
    it.done = tops.filter((r) => r.done).length; it.total = tops.length;
  }

  /* --------------------------------------------------------------------- */
  function mount(root, opts) {
    const T = opts.transport;
    const S = {
      mode: opts.mode || 'standalone', tabs: [], recent: [], active: null,
      doc: null, q: '', filter: 'all', open: {}, rail: opts.rail != null ? opts.rail : opts.mode !== 'embedded',
      picker: false, pathTyped: '', runby: false, runTyped: '',
      queue: [], inflight: false, save: 'saved', savedAt: 0, err: '',
      undo: [], redo: [], typing: null, live: {}, toast: null, readOnlyAck: false, loading: true,
      kick: null,
    };
    let flushTimer = null, toastTimer = null;

    const model = () => S.doc && S.doc.model;
    const its = () => (model() ? model().units.flatMap((u) => u.iterations) : []);
    const itBy = (v) => its().find((i) => i.version === v);
    const cur = () => its().find((i) => i.current);
    const readOnly = () => !S.doc || !model().editable || (S.doc.tidy && S.doc.tidy.needed);
    const openSet = () => (S.open[S.active] = S.open[S.active] || new Set(cur() ? [cur().version] : []));

    function toast(msg, isErr) {
      S.toast = { msg, isErr }; clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { S.toast = null; paintToast(); }, isErr ? 7000 : 3500);
      paintToast();
    }
    function paintToast() {
      let el = root.querySelector('.pp-toast');
      if (!S.toast) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('div'); el.setAttribute('role', 'status'); root.appendChild(el); }
      el.className = 'pp-toast' + (S.toast.isErr ? ' is-err' : ''); el.textContent = S.toast.msg;
    }

    /* ---- loading ------------------------------------------------------ */
    async function loadState() {
      const st = await T.state();
      const before = S.tabs.map((t) => t.id + (t.opened_by || '') + t.opened_at).join();
      S.tabs = st.tabs; S.recent = st.recent;
      const after = S.tabs.map((t) => t.id + (t.opened_by || '') + t.opened_at).join();
      if (!S.active || !S.tabs.some((t) => t.id === S.active)) S.active = st.active || (S.tabs[0] && S.tabs[0].id) || null;
      return before !== after;
    }
    async function loadDoc(id, flash) {
      if (!id) { S.doc = null; render(); return; }
      const d = await T.plan(id);
      if (id !== S.active) return;
      const old = S.doc && S.doc.id === id ? S.doc.model : null;
      S.doc = { id, path: d.path, name: d.name, model: d.model, tidy: d.tidy };
      if (flash && old) markLive(old, d.model);
      S.loading = false;
      render(keepCaret());
    }
    function markLive(oldM, newM) {
      const prev = {}; oldM.units.forEach((u) => u.iterations.forEach((i) => { prev[i.version] = i.rows; }));
      const now = Date.now();
      newM.units.forEach((u) => u.iterations.forEach((it) => {
        const o = prev[it.version] || [];
        it.rows.forEach((r, j) => {
          const was = o[j];
          if (!was || was.text !== r.text || was.done !== r.done || was.depth !== r.depth) S.live[it.version + ':' + j] = now;
        });
      }));
      setTimeout(() => { S.live = {}; root.querySelectorAll('.pp-row.is-live').forEach((n) => n.classList.remove('is-live')); }, 2600);
    }

    /* ---- caret ---------------------------------------------------------- */
    function keepCaret() {
      const a = document.activeElement;
      if (!a || !root.contains(a)) return null;
      const row = a.closest('.pp-row');
      const sel = getSelection(); const off = sel.rangeCount ? sel.getRangeAt(0).startOffset : 0;
      if (row) return { it: row.dataset.it, row: +row.dataset.row, at: off, text: a.textContent };
      if (a.matches('[data-q]')) return { q: true };
      return null;
    }
    function caretAt(v, row, at) {
      const el = root.querySelector('.pp-row[data-it="' + v + '"][data-row="' + row + '"] .pp-text');
      if (!el) return;
      el.focus();
      const n = el.firstChild || el, len = el.textContent.length;
      const pos = at === 'end' || at == null ? len : Math.max(0, Math.min(at, len));
      const r = document.createRange(); r.setStart(n, n.nodeType === 3 ? pos : 0); r.collapse(true);
      const s = getSelection(); s.removeAllRanges(); s.addRange(r);
      markCaret(el);
    }
    function markCaret(el) {
      root.querySelectorAll('.is-caret').forEach((x) => x.classList.remove('is-caret'));
      const r = el && el.closest('.pp-row'); if (r) r.classList.add('is-caret');
    }
    const offset = () => { const s = getSelection(); return s.rangeCount ? s.getRangeAt(0).startOffset : 0; };

    /* ---- actions, queue and saving --------------------------------------- */
    function endTyping() { S.typing = null; }

    /** Apply ops locally, queue them, remember how to undo them. */
    function act(ops, inverse, focus, opts2) {
      if (readOnly()) { nudgeReadOnly(); return false; }
      const o = opts2 || {};
      try {
        for (const op of ops) {
          if (op.version) { const it = itBy(op.version); if (it && op.op !== 'goal' && op.op !== 'iteration_title') { applyLocal(it, op); tallyIt(it); } }
          applyMeta(op);
        }
      } catch (e) { toast(String(e.message || e), true); return false; }
      S.queue.push(...ops.map(clone));
      if (!o.noUndo) { S.undo.push({ ops: ops.map(clone), inverse: inverse.map(clone) }); if (S.undo.length > 200) S.undo.shift(); S.redo = []; }
      if (!o.keepTyping) endTyping();
      render(focus);
      schedule(o.debounce ? 450 : 0);
      return true;
    }
    function applyMeta(op) {
      const m = model();
      if (op.op === 'goal') itBy(op.version).goal = op.text;
      else if (op.op === 'iteration_title') { const it = itBy(op.version); const w = op.text.match(/^\[([A-Za-z0-9][A-Za-z0-9._-]*)\]\s*(.*)$/); it.wp = w ? w[1] : null; it.title = w ? w[2] : op.text; }
      else if (op.op === 'major_title') { const u = m.units.find((x) => x.version === op.major); if (u) u.title = op.text; }
      else if (op.op === 'plan_title') m.title = op.text;
      else if (op.op === 'plan_agent') m.agent = op.agent || null;
    }
    function schedule(ms) { clearTimeout(flushTimer); S.save = 'saving'; paintSave(); flushTimer = setTimeout(flush, ms); }

    async function flush(retried, batch) {
      if (S.inflight) return;
      if (!batch) { if (!S.queue.length) { if (S.save === 'saving') { S.save = 'saved'; paintSave(); } return; } batch = S.queue.splice(0, 100); }
      S.inflight = true; S.save = 'saving'; paintSave();
      let res;
      try { res = await T.edit(S.doc.id, model().version, batch, false); }
      catch (e) { res = { status: 0, body: { error: 'powerplan web is not reachable (' + (e.message || e) + ')' } }; }
      S.inflight = false;
      const b = res.body || {};
      if (res.status === 200) {
        model().version = b.version;
        S.save = 'saved'; S.savedAt = Date.now(); S.err = '';
        if (!S.queue.length) adopt(b.model);
        else flush();
        paintSave();
        return;
      }
      if (res.status === 409 && !retried) {
        // Someone else wrote in between. Retry once on top of their version:
        // the server follows each row by the text it had (expect).
        model().version = b.version;
        return flush(true, batch);
      }
      if (res.status === 428) { S.doc.tidy = { needed: true, lines: b.tidy_lines }; S.queue = []; await loadDoc(S.doc.id); return; }
      S.queue = []; S.undo = []; S.redo = []; endTyping();
      S.save = 'error'; S.err = b.error || 'save failed';
      if (res.status === 409) toast('This plan changed on disk while you edited the same rows, and your last change could not be merged. The plan was reloaded.', true);
      else toast('Not saved: ' + S.err, true);
      if (b.model) adopt(b.model, true); else if (res.status) await loadDoc(S.doc.id).catch(() => {});
      paintSave();
    }
    function adopt(m, flash) {
      const same = JSON.stringify(stripV(m)) === JSON.stringify(stripV(model()));
      if (flash) markLive(model(), m);
      S.doc.model = m;
      if (S.doc.tidy) S.doc.tidy.needed = false;
      if (!same) render(keepCaret());
    }
    const stripV = (m) => Object.assign({}, m, { version: '' });

    function nudgeReadOnly() {
      if (!S.doc) return;
      if (!model().editable) toast('This file has no vX.Y.Z iterations, so it opens read-only.');
      else if (S.doc.tidy && S.doc.tidy.needed) toast('Tidy the plan first (the banner above), or keep it read-only.');
    }
    async function tidyNow() {
      S.save = 'saving'; paintSave();
      const res = await T.edit(S.doc.id, model().version, [], true);
      if (res.status === 200) { S.doc.tidy = { needed: false, lines: 0 }; S.doc.model = res.body.model; S.save = 'saved'; S.savedAt = Date.now(); render(); toast('Tidied and saved. From now on only what you change is written.'); }
      else { S.save = 'error'; S.err = (res.body && res.body.error) || 'tidy failed'; paintSave(); toast('Not tidied: ' + S.err, true); }
    }

    function undo(redo) {
      const from = redo ? S.redo : S.undo, to = redo ? S.undo : S.redo;
      const e = from.pop(); if (!e) return;
      endTyping();
      const ops = redo ? e.ops : e.inverse;
      if (act(ops, [], null, { noUndo: true })) { to.push(e); const f = focusFor(ops); if (f) caretAt(f.v, f.row, 'end'); }
    }
    function focusFor(ops) {
      const last = ops[ops.length - 1]; if (!last || !last.version || last.row == null && last.after == null) return null;
      const it = itBy(last.version); if (!it) return null;
      const row = last.op === 'insert' ? (last.after == null ? 0 : last.after + 1) : Math.min(last.row, it.rows.length - 1);
      return row >= 0 ? { v: last.version, row } : null;
    }

    /* ---- rendering --------------------------------------------------------- */
    const saveText = () => S.save === 'saving' ? 'Saving…' : S.save === 'error' ? '<b>Not saved</b> · ' + esc(S.err) : S.savedAt ? '<b>Saved</b> · ' + esc(ago(S.savedAt / 1000)) : 'Up to date';
    const paintSave = () => root.querySelectorAll('[data-save]').forEach((n) => { n.innerHTML = saveText(); n.classList.toggle('is-err', S.save === 'error'); });

    function tabsHtml() {
      return '<div class="pp-tabs" role="tablist">' + S.tabs.map((t) => '<button class="pp-tab' + (t.id === S.active ? ' is-on' : '') + '" role="tab" data-tab="' + t.id + '" title="' + esc(t.path) + '"><span class="pp-ring" style="--p:' + (t.pct || 0) + '"></span><span class="pp-tab__n">' + esc(t.name.replace(/\.md$/, '')) + '</span>' +
        (t.opened_by ? '<span class="pp-chipag' + (Date.now() / 1000 - t.opened_at < 600 ? ' is-live' : '') + '" title="Opened by ' + esc(t.opened_by) + ' ' + esc(ago(t.opened_at)) + '">' + esc(t.opened_by) + '</span>' : '') +
        '<span class="pp-tab__x" data-close="' + t.id + '" title="Close">×</span></button>').join('') +
        '<button class="pp-tab pp-tab--add" data-picker title="Open a plan">+</button><span class="pp-tabs__sp"></span></div>' + (S.picker ? pickerHtml(false) : '');
    }
    function pickerHtml(wide) {
      const q = S.pathTyped.toLowerCase();
      const list = S.recent.filter((r) => !q || r.path.toLowerCase().includes(q));
      return '<div class="pp-pick' + (wide ? ' is-wide' : '') + '" role="dialog" aria-label="Open a plan"><div class="pp-pathin"><input class="pp-search" data-path placeholder="Find a recent plan, or paste a path to a .md plan" value="' + esc(S.pathTyped) + '"><button class="pp-btn pp-btn--pri" data-openpath>Open</button></div>' +
        '<div class="pp-pick__lab">Recent plans</div>' +
        (list.length ? list.map((r) => '<div class="pp-pick__row' + (r.open ? ' is-hl' : '') + '" data-recent="' + esc(r.path) + '"><span class="pp-ring pp-ring--lg" style="--p:' + (r.pct || 0) + '"></span><div><div><b>' + esc(r.name) + '</b> <span class="mono">' + esc(r.path.replace(/[\\/][^\\/]+$/, '')) + '</span></div><div class="pp-pick__sub">' +
          esc(!r.exists ? 'file not found' : r.plan === false ? 'read-only outline: no vX.Y.Z iterations' : (r.current || 'all iterations done')) + (r.agent ? ' · run by <span class="mono">' + esc(r.agent) + '</span>' : '') + '</div></div><div class="pp-pick__when">' + esc((r.opened_by ? 'opened by ' + r.opened_by + ' · ' : '') + (r.open ? 'open' : ago(r.opened_at))) + '</div></div>').join('')
          : '<div class="pp-pick__sub" style="padding:6px 8px">No recent plans yet.</div>') +
        '<div class="pp-pick__foot">Agents open plans here too: <code>open_plan(path="plans/pln_x.md", agent="codex-5.3")</code> over MCP. The plan opens as a tab with the agent\'s name.</div></div>';
    }
    function runbyHtml() {
      const a = model().agent;
      let h = '<span class="pp-runw"><button class="pp-runby" data-runby' + (readOnly() ? ' disabled' : '') + '>Run by<span class="mono">' + (a ? esc(a) : 'nobody yet') + '</span> ▾</button>';
      if (S.runby) {
        const seen = [...new Set([a, ...its().flatMap((i) => i.rows.map((r) => r.agent)), ...S.tabs.map((t) => t.opened_by)].filter(Boolean))];
        const ok = !S.runTyped || AGENT_RE.test(S.runTyped);
        h += '<div class="pp-runpop"><input class="pp-runin' + (ok ? '' : ' is-bad') + '" value="' + esc(S.runTyped) + '" placeholder="Agent name, then Enter" aria-label="Agent name">' +
          '<div class="pp-hint' + (ok ? '' : ' is-bad') + '">' + (ok ? 'Letters, digits, dots and dashes.' : 'Only letters, digits, dots and dashes. No spaces.') + '</div>' +
          seen.map((x) => '<div class="pp-opt' + (x === a ? ' is-on' : '') + '" data-agent="' + esc(x) + '"><span class="mono">' + esc(x) + '</span>' + (x === a ? '<small>current</small>' : '') + '</div>').join('') +
          (a ? '<div class="pp-opt" data-agent=""><span>Nobody</span></div>' : '') +
          '<div class="pp-runmd">Saved in the plan as <code>**Agent:** ' + esc(S.runTyped && ok ? S.runTyped : a || 'name') + '</code></div></div>';
      }
      return h + '</span>';
    }
    function kickBtnHtml() {
      if (!opts.kickoff || !model().editable) return '';
      const c = cur(), links = c && opts.links ? opts.links(c.version) || {} : {};
      const n = Object.keys(links).length;
      return (n ? '<span class="pp-linked" data-testid="pp-linked">' + esc(c.version) + ' on the board · ' + n + ' card' + (n === 1 ? '' : 's') + '</span>' : '') +
        '<button class="pp-btn' + (n ? '' : ' pp-btn--pri') + ' pp-kick" data-kickoff>Kick off…</button>';
    }
    function headHtml() {
      const m = model(), all = its(), rows = all.flatMap((i) => i.rows), ticked = rows.filter((r) => r.done).length;
      const tasks = all.reduce((a, i) => ({ done: a.done + i.done, total: a.total + i.total }), { done: 0, total: 0 });
      const subs = rows.filter((r) => r.depth).length, p = pct(ticked, rows.length);
      const ed = readOnly() ? 'false' : 'plaintext-only';
      return '<header class="pp-head"><div><div class="pp-eyebrow"><span>PowerPlan plan</span><span class="mono" title="' + esc(S.doc.path) + '">' + esc(S.doc.name) + '</span><span class="pp-live" title="Follows changes on disk">live</span>' +
        (readOnly() ? '<span class="pp-ro">read-only</span>' : '<span class="pp-save" data-save>' + saveText() + '</span>') + '</div>' +
        '<div class="pp-titlerow"><h1 class="pp-title pp-ed" data-edit="plan_title" contenteditable="' + ed + '" spellcheck="false">' + esc(m.title || S.doc.name) + '</h1>' + runbyHtml() + kickBtnHtml() + '</div>' +
        (m.goal ? '<div class="pp-eyebrow" style="font-size:13px;margin-top:2px">' + esc(strip(m.goal)) + '</div>' : '') + '</div>' +
        '<div class="pp-headr"><div class="pp-prog"><span>' + ticked + ' of ' + rows.length + ' boxes ticked<b>' + p + ' %</b></span>' + bar(p) + '</div>' +
        '<span class="pp-chip"><b>' + m.units.length + '</b> units</span><span class="pp-chip"><b>' + all.length + '</b> iterations</span><span class="pp-chip"><b>' + tasks.done + '/' + tasks.total + '</b> tasks</span><span class="pp-chip"><b>' + subs + '</b> subtasks</span></div></header>';
    }
    const itDone = (it) => it.complete || (it.total > 0 && it.done === it.total);
    function shown(it) {
      if (S.filter === 'open' && itDone(it)) return false;
      if (S.filter === 'done' && !itDone(it)) return false;
      if (!S.q) return true;
      const q = S.q.toLowerCase();
      return (it.version + ' ' + it.title + ' ' + (it.wp || '')).toLowerCase().includes(q) || it.rows.some((r) => r.text.toLowerCase().includes(q));
    }
    function toolHtml() {
      const all = its(), done = all.filter(itDone).length, vis = all.filter(shown).length;
      const seg = [['all', 'All', all.length], ['open', 'Open', all.length - done], ['done', 'Done', done]];
      return '<div class="pp-tool"><input class="pp-search" data-q placeholder="Search titles and tasks (/)" value="' + esc(S.q) + '" aria-label="Search">' +
        '<div class="pp-seg" role="group" aria-label="Filter">' + seg.map(([k, l, n]) => '<button data-filter="' + k + '" class="' + (S.filter === k ? 'is-on' : '') + '">' + l + ' ' + n + '</button>').join('') + '</div>' +
        '<button class="pp-pill" data-expand>Expand all</button><button class="pp-pill" data-collapse>Collapse all</button>' +
        '<span class="pp-note">' + (S.q || S.filter !== 'all' ? vis + ' of ' + all.length + ' iterations shown' : '') + '</span></div>';
    }
    function railHtml() {
      const c = cur();
      return '<aside class="pp-rail"><div class="pp-railh"><span>' + (S.rail ? 'Units' : '') + '</span><button data-rail title="' + (S.rail ? 'Collapse' : 'Expand') + ' the rail">' + (S.rail ? '‹' : '›') + '</button></div>' +
        model().units.map((u) => {
          const t = u.iterations.reduce((a, i) => ({ done: a.done + i.done, total: a.total + i.total }), { done: 0, total: 0 });
          const now = c && u.iterations.includes(c);
          return '<button class="pp-unit' + (now ? ' is-now' : '') + '" data-unit="' + esc(u.version) + '" title="' + esc(u.version + ' ' + u.title) + '"><span class="pp-ring" style="--p:' + pct(t.done, t.total) + '"></span><span class="mono">' + esc(u.version) + '</span><span class="pp-unit__n">' + esc(u.title) + '</span><span class="pp-num">' + t.done + '/' + t.total + '</span>' + bar(pct(t.done, t.total)) + '</button>';
        }).join('') + '</aside>';
    }
    function rowsHtml(it) {
      const ed = readOnly() ? 'false' : 'plaintext-only';
      let html = '<ul class="pp-rows">';
      const links = (opts.links && opts.links(it.version)) || {};
      let ti = 0;
      it.rows.forEach((r, i) => {
        if (!r.depth) ti++;
        const link = !r.depth ? links[ti] : null;
        let subCount = '';
        if (!r.depth) {
          let d = 0, n = 0; for (let j = i + 1; j < it.rows.length && it.rows[j].depth; j++) { n++; if (it.rows[j].done) d++; }
          if (n) subCount = d + '/' + n;
        }
        const live = S.live[it.version + ':' + i];
        html += '<li class="pp-row' + (live ? ' is-live' : '') + '" data-it="' + esc(it.version) + '" data-row="' + i + '" data-depth="' + r.depth + '" data-done="' + r.done + '" data-need="' + needs(r) + '">' +
          '<button class="pp-box" tabindex="-1" role="checkbox" aria-checked="' + r.done + '" aria-label="' + (r.done ? 'Untick' : 'Tick') + '"></button><div class="pp-line"><div class="pp-text" contenteditable="' + ed + '" spellcheck="false">' + hl(r.text, S.q) + '</div>' +
          '<span class="pp-tags">' + (needs(r) ? '<span class="pp-need">needs you</span>' : '') + (r.agent ? '<span class="pp-chipag">' + esc(r.agent) + '</span>' : '') + (link ? cardChip(link) : '') + '</span></div>' +
          '<span class="pp-sub">' + subCount + '</span></li>';
      });
      return html + '</ul>' + (readOnly() ? '' : '<div class="pp-add" data-add="' + esc(it.version) + '">Add a task</div>');
    }
    const COLS = { todo: 'To do', doing: 'Doing', waiting: 'Waiting on you', done: 'Done' };
    function cardChip(l) {
      return '<span class="pp-bc" data-col="' + esc(l.column) + '" title="Card #' + esc(l.card) + (l.board ? ' on ' + esc(l.board) : '') + '"><span class="mono">#' + esc(l.card) + '</span>' + (COLS[l.column] || esc(l.column)) + (l.assignee && l.column !== 'todo' ? ' · ' + esc(l.assignee) : '') + '</span>';
    }
    function kickColumn(r) { return r.done ? 'done' : needs(r) ? 'waiting' : 'todo'; }
    function kickoffHtml() {
      const k = S.kick, it = itBy(k.version) || cur();
      if (!it) return '';
      const links = (opts.links && opts.links(it.version)) || {};
      const tasks = []; it.rows.forEach((r, i) => { if (!r.depth) { const subs = []; for (let j = i + 1; j < it.rows.length && it.rows[j].depth; j++) subs.push(it.rows[j]); tasks.push({ r, subs, n: tasks.length + 1 }); } });
      const open = its().filter((x) => x.rows.length || x === it);
      const fresh = tasks.filter((t) => !links[t.n]).length;
      let body;
      if (k.result) {
        const res = k.result;
        body = '<div class="pp-f"><label>Done</label><div><p style="margin:4px 0 8px">' + res.created + ' card' + (res.created === 1 ? '' : 's') + ' added to <b>' + esc(res.board || '') + '</b>' + (res.cards && res.cards.length > res.created ? ', ' + (res.cards.length - res.created) + ' already there' : '') + '.</p>' +
          (res.spawn && res.spawn.length ? '<p class="pp-hint">Start agents on the To do cards from PowerSpawn (each worker takes over its card, and its task is ticked when it succeeds):</p><pre class="pp-code" data-copy>' + esc(res.spawn.join('\n')) + '</pre><button class="pp-btn" data-copyspawn>Copy</button>' : '') + '</div></div>';
      } else {
        body = '<div class="pp-f"><label>Iteration</label><div><select class="pp-selin" data-kickit>' + open.map((x) => '<option value="' + esc(x.version) + '"' + (x === it ? ' selected' : '') + '>' + esc(x.version + ' — ' + x.title + (itDone(x) ? ' (done)' : '')) + '</option>').join('') + '</select></div></div>' +
          '<div class="pp-f"><label>Board</label><div>' + (k.boards == null ? '<span class="pp-hint">Loading boards…</span>' : '<select class="pp-selin" data-kickboard>' + k.boards.map((b) => '<option value="' + esc(b.id) + '"' + (b.id === k.boardId ? ' selected' : '') + '>' + esc(b.title) + '</option>').join('') + '<option value=""' + (!k.boardId ? ' selected' : '') + '>New board “' + esc(it.version + ' ' + it.title) + '”</option></select>') + '</div></div>' +
          '<div class="pp-f"><label>Cards</label><div><ul class="pp-prev">' + tasks.map((t) => { const col = links[t.n] ? links[t.n].column : kickColumn(t.r); const who = needs(t.r) ? 'you' : (t.r.agent || model().agent || ''); return '<li><span class="pp-bc" data-col="' + col + '">' + (links[t.n] ? '#' + esc(links[t.n].card) + ' ' : '') + COLS[col] + '</span><span class="pp-prev__t">' + esc(t.r.text) + (t.subs.length ? ' <span class="pp-num">· checklist ' + t.subs.filter((y) => y.done).length + '/' + t.subs.length + '</span>' : '') + '</span>' + (who ? '<span class="pp-chipag">' + esc(who) + '</span>' : '<span></span>') + '</li>'; }).join('') + '</ul>' +
          '<p class="pp-hint">Each task becomes one card labelled <code>' + esc(it.version) + '</code>' + (it.wp ? ', <code>' + esc(it.wp) + '</code>' : '') + ' and <code>plan</code>. Subtasks become its checklist. Ticked tasks go straight to Done, owner requests wait on you, and tasks already on the board are left as they are. When a card reaches Done, its task is ticked here.</p></div></div>';
      }
      return '<div class="pp-scrim" data-kickscrim><div class="pp-dlg" role="dialog" aria-label="Kick off"><div class="pp-dlg__h"><div><div class="pp-eyebrow">Kick off to the Agent Board</div><h2><span class="mono">' + esc(it.version) + '</span> ' + esc(it.title) + '</h2></div><button class="pp-x" data-kickclose aria-label="Close">×</button></div>' +
        '<div class="pp-dlg__b">' + body + '</div><div class="pp-dlg__f">' + (k.error ? '<span class="pp-hint is-bad">' + esc(k.error) + '</span>' : '<span class="pp-hint"></span>') +
        (k.result ? '<button class="pp-btn pp-btn--pri" data-kickclose>Done</button>' : '<button class="pp-btn" data-kickclose>Cancel</button><button class="pp-btn pp-btn--pri" data-kickgo' + (k.busy || k.boards == null ? ' disabled' : '') + '>' + (k.busy ? 'Kicking off…' : fresh ? 'Kick off ' + fresh + ' card' + (fresh === 1 ? '' : 's') : 'All tasks are on the board') + '</button>') + '</div></div></div>';
    }
    async function openKickoff() {
      const c = cur();
      S.kick = { version: c ? c.version : (its()[0] || {}).version, boards: null, boardId: '', busy: false };
      render();
      try {
        const boards = await opts.kickoff.boards();
        S.kick.boards = boards; S.kick.boardId = (boards[0] || {}).id || '';
      } catch (e) { S.kick.boards = []; S.kick.error = String(e.message || e); }
      render();
    }
    async function runKickoff() {
      const k = S.kick; if (!k || k.busy) return;
      await flushNow();
      k.busy = true; k.error = ''; render();
      try {
        k.result = await opts.kickoff.run({ version: k.version, boardId: k.boardId });
      } catch (e) { k.error = String(e.message || e); }
      k.busy = false; render();
    }
    function cardHtml(it) {
      const open = openSet().has(it.version) || (S.q && shown(it));
      const ed = readOnly() || !open ? 'false' : 'plaintext-only';
      return '<section class="pp-card' + (open ? ' is-open' : '') + '" data-card="' + esc(it.version) + '"><div class="pp-sum" data-toggle="' + esc(it.version) + '"><span class="pp-chev">›</span><span class="mono">' + esc(it.version) + '</span>' +
        (it.wp ? '<span class="pp-wp">' + esc(it.wp) + '</span>' : '<span></span>') + '<span class="pp-sum__t' + (open && !readOnly() ? ' pp-ed' : '') + '" data-edit="iteration_title" data-v="' + esc(it.version) + '" contenteditable="' + ed + '" spellcheck="false">' + hl(it.title, S.q) + '</span>' +
        (it.current ? '<span class="pp-badge">current</span>' : it.complete ? '<span class="pp-badge">done</span>' : '<span></span>') + '<span class="pp-num">' + it.done + '/' + it.total + '</span>' + bar(pct(it.done, it.total)) + '</div>' +
        (open ? '<div class="pp-cardb"><div class="pp-goal"><b>Goal</b><span class="pp-goal__t' + (readOnly() ? '' : ' pp-ed') + '" data-edit="goal" data-v="' + esc(it.version) + '" contenteditable="' + (readOnly() ? 'false' : 'plaintext-only') + '" spellcheck="false">' + esc(it.goal || '') + '</span></div>' + rowsHtml(it) +
          (it.current && !readOnly() ? '<div class="pp-keys"><span><kbd>Enter</kbd>new row</span><span><kbd>Tab</kbd>subtask</span><span><kbd>Alt ↑↓</kbd>move</span><span><kbd>Ctrl Enter</kbd>tick</span><span><kbd>Ctrl Z</kbd>undo</span><span>Saves as you type</span></div>' : '') + '</div>' : '') + '</section>';
    }
    function mainHtml() {
      const m = model();
      let h = '<main class="pp-main"><div class="pp-inner">';
      if (!m.editable) h += '<div class="pp-tidy"><p><b>Read-only outline.</b> This file has no <code>### vX.Y.Z — Title</code> iterations, so PowerPlan shows it but does not edit it.</p></div>';
      else if (S.doc.tidy && S.doc.tidy.needed) h += '<div class="pp-tidy"><p><b>This plan was written by hand.</b> Your first change will also tidy ' + S.doc.tidy.lines + ' other line' + (S.doc.tidy.lines === 1 ? '' : 's') + ' (blank lines, bullet style). After that, only what you change is written.</p>' +
        (S.readOnlyAck ? '<button class="pp-btn pp-btn--pri" data-tidy>Tidy and allow edits</button>' : '<button class="pp-btn pp-btn--pri" data-tidy>Tidy and save</button><button class="pp-btn" data-keepro>Keep it read-only</button>') + '</div>';
      let any = false;
      m.units.forEach((u) => {
        const vis = u.iterations.filter(shown); if (!vis.length) return; any = true;
        const t = u.iterations.reduce((a, i) => ({ done: a.done + i.done, total: a.total + i.total }), { done: 0, total: 0 });
        h += '<div class="pp-unitblock" data-unitblock="' + esc(u.version) + '"><div class="pp-unith"><span class="mono">' + esc(u.version) + '</span><h2' + (u.version && !readOnly() ? ' class="pp-ed" data-edit="major_title" data-major="' + esc(u.version) + '" contenteditable="plaintext-only"' : '') + ' spellcheck="false">' + esc(u.title) + '</h2><span class="pp-num">' + t.done + '/' + t.total + ' · ' + pct(t.done, t.total) + ' %</span>' + bar(pct(t.done, t.total), 120) + '</div>' + vis.map(cardHtml).join('') + '</div>';
      });
      if (!any) h += '<div class="pp-empty">' + (its().length ? 'No iteration matches.' : 'No iterations yet.') + '</div>';
      if (m.backlog && m.backlog.length && S.filter !== 'done' && !S.q) h += '<div class="pp-backlog"><h3>Backlog · ' + m.backlog.length + '</h3><ul>' + m.backlog.map((b) => '<li>' + esc(strip(b)) + '</li>').join('') + '</ul></div>';
      return h + '</div></main>';
    }
    function emptyHtml() {
      return '<main class="pp-main"><div class="pp-inner"><div class="pp-empty"><h2>' + (S.loading ? 'Loading…' : 'No plan open') + '</h2>' + (S.loading ? '' : 'Open a recent plan or paste the path of a plan file.') + '</div>' + (S.loading ? '' : pickerHtml(true)) + '</div></main>';
    }

    function render(focus) {
      const sc = root.querySelector('.pp-main'); const top = sc ? sc.scrollTop : 0;
      const qFocus = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-q],[data-path]') ? document.activeElement.dataset.q != null ? '[data-q]' : '[data-path]' : null;
      root.className = 'pp' + (S.rail ? '' : ' pp--railshut') + (opts.className ? ' ' + opts.className : '');
      root.dataset.readonly = String(!!(S.doc && readOnly()));
      root.innerHTML = '<div class="pp-shell">' + (S.mode === 'standalone' ? tabsHtml() : '') + '</div>' +
        (S.doc ? headHtml() + toolHtml() + '<div class="pp-body">' + railHtml() + mainHtml() + '</div>' : emptyHtml()) +
        (S.kick && S.doc ? kickoffHtml() : '');
      const sc2 = root.querySelector('.pp-main'); if (sc2) sc2.scrollTop = top;
      if (qFocus) { const q = root.querySelector(qFocus); if (q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }
      if (focus) {
        if (focus.it != null) {
          let row = focus.row; const it = itBy(focus.it);
          if (it && focus.text != null && (!it.rows[row] || it.rows[row].text !== focus.text)) {
            const hits = it.rows.map((r, j) => (r.text === focus.text ? j : -1)).filter((j) => j >= 0);
            if (hits.length) row = hits.reduce((a, b) => (Math.abs(b - focus.row) < Math.abs(a - focus.row) ? b : a));
          }
          caretAt(focus.it, row, focus.at);
        }
      }
      paintToast();
    }
    function scrollToCurrent() {
      const c = cur(); if (!c) return;
      const card = root.querySelector('[data-card="' + c.version + '"]'), sc = root.querySelector('.pp-main');
      if (card && sc) sc.scrollTop = Math.max(0, card.offsetTop - 60);
    }

    /* ---- row helpers ---------------------------------------------------- */
    function rowCtx(el) {
      const li = el.closest('.pp-row'); if (!li) return null;
      const it = itBy(li.dataset.it); const i = +li.dataset.row;
      return it && it.rows[i] ? { it, v: it.version, i, row: it.rows[i] } : null;
    }
    const rowSnapshot = (r) => ({ text: r.text, done: r.done, depth: r.depth, agent: r.agent });

    function doTick(c) {
      const was = c.row.done;
      act([{ op: 'tick', version: c.v, row: c.i, done: !was, expect: c.row.text }], [{ op: 'tick', version: c.v, row: c.i, done: was, expect: c.row.text }], { it: c.v, row: c.i, at: offset() });
    }
    function doSplit(c, at) {
      const t = c.row.text, before = t.slice(0, at), after = t.slice(at);
      if (at === 0 && t) {
        // Enter at the start of a filled row opens an empty row above it.
        act([{ op: 'insert', version: c.v, after: c.i - 1, text: '', depth: c.row.depth, after_expect: c.i > 0 ? c.it.rows[c.i - 1].text : undefined }],
          [{ op: 'delete', version: c.v, row: c.i, expect: '' }], { it: c.v, row: c.i + 1, at: 0 });
        return;
      }
      const ops = [];
      if (after) ops.push({ op: 'text', version: c.v, row: c.i, text: before, expect: t });
      ops.push({ op: 'insert', version: c.v, after: c.i, text: after, depth: c.row.depth, after_expect: before });
      const inv = [{ op: 'delete', version: c.v, row: c.i + 1, expect: after }];
      if (after) inv.push({ op: 'text', version: c.v, row: c.i, text: t, expect: before });
      act(ops, inv, { it: c.v, row: c.i + 1, at: 0 });
    }
    function doDelete(c, focusPrev) {
      const s = rowSnapshot(c.row);
      const inv = [{ op: 'insert', version: c.v, after: c.i - 1, text: s.text, depth: s.depth, done: s.done, agent: s.agent || undefined, after_expect: c.i > 0 ? c.it.rows[c.i - 1].text : undefined }];
      const target = focusPrev && c.i > 0 ? { it: c.v, row: c.i - 1, at: 'end' } : { it: c.v, row: Math.min(c.i, c.it.rows.length - 2), at: 0 };
      act([{ op: 'delete', version: c.v, row: c.i, expect: s.text }], inv, target.row >= 0 ? target : null);
    }
    function doMerge(c) {
      const prev = c.it.rows[c.i - 1], pt = prev.text, s = rowSnapshot(c.row);
      act([{ op: 'text', version: c.v, row: c.i - 1, text: pt + s.text, expect: pt }, { op: 'delete', version: c.v, row: c.i, expect: s.text }],
        [{ op: 'text', version: c.v, row: c.i - 1, text: pt, expect: pt + s.text }, { op: 'insert', version: c.v, after: c.i - 1, text: s.text, depth: s.depth, done: s.done, agent: s.agent || undefined, after_expect: pt }],
        { it: c.v, row: c.i - 1, at: pt.length });
    }
    function doDepth(c, out) {
      if (out ? c.row.depth === 0 : c.row.depth === 1 || c.i === 0) return;
      act([{ op: out ? 'outdent' : 'indent', version: c.v, row: c.i, expect: c.row.text }], [{ op: out ? 'indent' : 'outdent', version: c.v, row: c.i, expect: c.row.text }], { it: c.v, row: c.i, at: offset() });
    }
    function doMove(c, dir) {
      const probe = clone(c.it); const j = applyLocal(probe, { op: 'move', row: c.i, dir });
      if (j === c.i) return;
      act([{ op: 'move', version: c.v, row: c.i, dir, expect: c.row.text }], [{ op: 'move', version: c.v, row: j, dir: -dir, expect: c.row.text }], { it: c.v, row: j, at: offset() });
    }
    function doType(c, text) {
      const ty = S.typing;
      if (ty && ty.v === c.v && ty.row === c.i && S.queue.includes(ty.op)) {
        ty.op.text = text; ty.entry.ops[0].text = text; ty.entry.inverse[0].expect = text;
        c.row.text = text; schedule(450); return;
      }
      const old = c.row.text;
      if (old === text) return;
      c.row.text = text;
      const op = { op: 'text', version: c.v, row: c.i, text, expect: old };
      const entry = { ops: [clone(op)], inverse: [{ op: 'text', version: c.v, row: c.i, text: old, expect: text }] };
      S.queue.push(op); S.undo.push(entry); S.redo = [];
      S.typing = { v: c.v, row: c.i, op, entry };
      schedule(450);
    }
    function doPaste(c, text, at) {
      const lines = text.replace(/\r\n?/g, '\n').split('\n').map((l) => l.replace(/^\s*[-*+]\s+(\[[ xX]\]\s+)?/, '').trimEnd()).filter((l) => l.trim());
      if (!lines.length) return;
      const t = c.row.text, head = t.slice(0, at), tail = t.slice(at);
      if (lines.length === 1) { doType(c, head + lines[0] + tail); endTyping(); render({ it: c.v, row: c.i, at: (head + lines[0]).length }); return; }
      const ops = [{ op: 'text', version: c.v, row: c.i, text: head + lines[0], expect: t }];
      const inv = [];
      let prevText = head + lines[0];
      lines.slice(1).forEach((l, k) => {
        const txt = k === lines.length - 2 ? l + tail : l;
        ops.push({ op: 'insert', version: c.v, after: c.i + k, text: txt, depth: c.row.depth, after_expect: prevText });
        prevText = txt;
      });
      for (let k = lines.length - 1; k >= 1; k--) inv.push({ op: 'delete', version: c.v, row: c.i + k, expect: k === lines.length - 1 ? lines[k] + tail : lines[k] });
      inv.push({ op: 'text', version: c.v, row: c.i, text: t, expect: head + lines[0] });
      act(ops, inv, { it: c.v, row: c.i + lines.length - 1, at: lines[lines.length - 1].length });
    }
    function commitMeta(el) {
      const kind = el.dataset.edit, text = el.textContent.replace(/\s+/g, ' ').trim();
      const m = model();
      if (kind === 'goal') { const it = itBy(el.dataset.v); if (!it || text === (it.goal || '')) return; act([{ op: 'goal', version: it.version, text }], [{ op: 'goal', version: it.version, text: it.goal || '' }]); }
      else if (kind === 'iteration_title') {
        const it = itBy(el.dataset.v); if (!it || !text || text === it.title) { if (!text) render(); return; }
        const full = (it.wp ? '[' + it.wp + '] ' : '') + text, old = (it.wp ? '[' + it.wp + '] ' : '') + it.title;
        act([{ op: 'iteration_title', version: it.version, text: full }], [{ op: 'iteration_title', version: it.version, text: old }]);
      } else if (kind === 'major_title') {
        const u = m.units.find((x) => x.version === el.dataset.major); if (!u || !text || text === u.title) { if (!text) render(); return; }
        act([{ op: 'major_title', major: u.version, text }], [{ op: 'major_title', major: u.version, text: u.title }]);
      } else if (kind === 'plan_title') {
        if (!text || text === m.title) { if (!text) render(); return; }
        act([{ op: 'plan_title', text }], [{ op: 'plan_title', text: m.title || '' }]);
      }
    }
    function setAgent(name) {
      const old = model().agent || '';
      S.runby = false; S.runTyped = '';
      if (name === old) { render(); return; }
      act([{ op: 'plan_agent', agent: name }], [{ op: 'plan_agent', agent: old }]);
    }

    /* ---- tabs ------------------------------------------------------------- */
    async function switchTab(id) {
      if (id === S.active && S.doc) return;
      await flushNow();
      S.active = id; S.doc = null; S.undo = []; S.redo = []; S.picker = false; S.q = '';
      S.loading = true; render();
      await loadDoc(id).catch((e) => toast('Could not open: ' + e.message, true));
      scrollToCurrent();
    }
    async function flushNow() { clearTimeout(flushTimer); for (let n = 0; n < 50 && (S.queue.length || S.inflight); n++) { if (!S.inflight) await flush(); else await new Promise((r) => setTimeout(r, 60)); } }
    async function openPath(path) {
      if (!path) return;
      const res = await T.open(path);
      if (res.status !== 200) { toast((res.body && res.body.error) || 'Could not open', true); return; }
      S.pathTyped = ''; S.picker = false;
      await loadState(); await switchTab(res.body.tab.id);
    }
    async function closeTab(id) {
      if (id === S.active) await flushNow();
      await T.close(id); await loadState();
      if (S.active !== (S.doc && S.doc.id)) { S.doc = null; if (S.active) await switchTab(S.active); else render(); } else render();
    }

    /* ---- events ------------------------------------------------------------ */
    root.addEventListener('focusin', (e) => { markCaret(e.target); });
    root.addEventListener('focusout', (e) => {
      const t = e.target;
      if (t.matches && t.matches('[data-edit]')) { commitMeta(t); return; }
      if (t.classList && t.classList.contains('pp-text')) {
        endTyping();
        // An empty row left behind is removed, so the file never keeps "- [ ]" lines.
        const c = rowCtx(t);
        setTimeout(() => {
          const now = document.activeElement;
          if (c && !c.row.text && !(now && now.closest && now.closest('.pp-row') === t.closest('.pp-row')) && root.contains(t)) {
            const fresh = rowCtx(t); if (fresh && !fresh.row.text) act([{ op: 'delete', version: fresh.v, row: fresh.i, expect: '' }], [], keepCaret(), { noUndo: true });
          }
        }, 0);
      }
    });
    root.addEventListener('change', (e) => {
      const t = e.target;
      if (!S.kick) return;
      if (t.matches('[data-kickit]')) { S.kick.version = t.value; render(); }
      if (t.matches('[data-kickboard]')) { S.kick.boardId = t.value; }
    });
    root.addEventListener('input', (e) => {
      const t = e.target;
      if (t.matches('[data-q]')) { S.q = t.value; render(); return; }
      if (t.matches('[data-path]')) { S.pathTyped = t.value; render(); return; }
      if (t.matches('.pp-runin')) { S.runTyped = t.value; const v = t.value; render(); const i = root.querySelector('.pp-runin'); i.focus(); i.setSelectionRange(v.length, v.length); return; }
      if (t.classList.contains('pp-text')) {
        const c = rowCtx(t); if (!c) return;
        if (readOnly()) { render(); nudgeReadOnly(); return; }
        const txt = t.textContent.replace(/\n/g, ' ');
        doType(c, txt);
        const sub = t.closest('.pp-row'); if (sub) sub.dataset.need = String(needs(c.row));
      }
    });
    root.addEventListener('paste', (e) => {
      const t = e.target;
      if (t.classList && t.classList.contains('pp-text')) {
        e.preventDefault(); const c = rowCtx(t); if (!c || readOnly()) return;
        const s = getSelection(); const r = s.rangeCount ? s.getRangeAt(0) : null;
        let at = r ? r.startOffset : c.row.text.length, end = r ? r.endOffset : at;
        if (end > at) { c.row.text = c.row.text.slice(0, at) + c.row.text.slice(end); }
        doPaste(c, (e.clipboardData || window.clipboardData).getData('text'), at);
      } else if (t.matches && t.matches('[data-edit]')) {
        e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text').replace(/\s*\n\s*/g, ' '));
      }
    });
    root.addEventListener('click', async (e) => {
      const t = e.target;
      if (S.kick) {
        if (t.closest('[data-kickclose]') || t.matches('[data-kickscrim]')) { S.kick = null; render(); return; }
        if (t.closest('[data-kickgo]')) { runKickoff(); return; }
        if (t.closest('[data-copyspawn]')) { const pre = root.querySelector('[data-copy]'); if (pre && navigator.clipboard) navigator.clipboard.writeText(pre.textContent).then(() => toast('Copied.'), () => {}); return; }
        return;
      }
      if (t.closest('[data-kickoff]')) { openKickoff(); return; }
      const box = t.closest('.pp-box'); if (box) { const c = rowCtx(box); if (c) doTick(c); return; }
      const cl = t.closest('[data-close]'); if (cl) { e.stopPropagation(); closeTab(cl.dataset.close); return; }
      const tab = t.closest('[data-tab]'); if (tab) { switchTab(tab.dataset.tab); return; }
      const add = t.closest('[data-add]');
      if (add) { const it = itBy(add.dataset.add); const n = it.rows.length; act([{ op: 'insert', version: it.version, after: n - 1, text: '', depth: 0, after_expect: n ? it.rows[n - 1].text : undefined }], [{ op: 'delete', version: it.version, row: n, expect: '' }], { it: it.version, row: n, at: 0 }); return; }
      const tg = t.closest('[data-toggle]');
      if (tg && !(t.closest('[data-edit]') && t.closest('.pp-card.is-open'))) { const v = tg.dataset.toggle, o = openSet(); o.has(v) ? o.delete(v) : o.add(v); render(); return; }
      const f = t.closest('[data-filter]'); if (f) { S.filter = f.dataset.filter; render(); return; }
      if (t.closest('[data-expand]')) { its().forEach((i) => openSet().add(i.version)); render(); return; }
      if (t.closest('[data-collapse]')) { openSet().clear(); render(); return; }
      if (t.closest('[data-rail]')) { S.rail = !S.rail; render(); return; }
      const u = t.closest('[data-unit]'); if (u) { const b = root.querySelector('[data-unitblock="' + u.dataset.unit + '"]'); const sc = root.querySelector('.pp-main'); if (b && sc) sc.scrollTo({ top: b.offsetTop, behavior: 'smooth' }); return; }
      if (t.closest('[data-picker]')) { S.picker = !S.picker; if (S.picker) loadState().then(() => render()); render(); if (S.picker) root.querySelector('[data-path]')?.focus(); return; }
      const rec = t.closest('[data-recent]'); if (rec) { openPath(rec.dataset.recent); return; }
      if (t.closest('[data-openpath]')) { openPath(S.pathTyped.trim()); return; }
      if (t.closest('[data-runby]')) { S.runby = !S.runby; S.runTyped = ''; render(); if (S.runby) root.querySelector('.pp-runin')?.focus(); return; }
      const ag = t.closest('[data-agent]'); if (ag) { setAgent(ag.dataset.agent); return; }
      if (t.closest('[data-tidy]')) { tidyNow(); return; }
      if (t.closest('[data-keepro]')) { S.readOnlyAck = true; render(); return; }
      if (S.runby && !t.closest('.pp-runw')) { S.runby = false; render(); }
      if (S.picker && !t.closest('.pp-pick')) { S.picker = false; render(); }
    });
    root.addEventListener('keydown', (e) => {
      const t = e.target, mod = e.ctrlKey || e.metaKey;
      if (t.matches('[data-path]') && e.key === 'Enter') { e.preventDefault(); const v = S.pathTyped.trim(); const hit = S.recent.filter((r) => r.path.toLowerCase().includes(v.toLowerCase())); openPath(/[\\/]/.test(v) || hit.length !== 1 ? v : hit[0].path); return; }
      if (t.matches('.pp-runin')) { if (e.key === 'Enter') { const v = t.value.trim(); if (!v || AGENT_RE.test(v)) setAgent(v); } else if (e.key === 'Escape') { S.runby = false; render(); } return; }
      if (e.key === 'Escape' && (S.picker || S.runby || S.kick)) { S.picker = false; S.runby = false; S.kick = null; render(); return; }
      if (t.matches('[data-q]') && e.key === 'Escape') { S.q = ''; t.blur(); render(); return; }
      if (t.matches('[data-edit]')) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); if (e.key === 'Escape') { render(); return; } t.blur(); } return; }
      if (mod && !e.altKey && (e.key === 'z' || e.key === 'Z' || e.key === 'y') && !t.matches('input')) { e.preventDefault(); undo(e.key === 'y' || e.shiftKey); return; }
      if (!t.classList.contains('pp-text')) return;
      const c = rowCtx(t); if (!c) return;
      if (readOnly()) { if (!['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'Tab'].includes(e.key) && !mod) { e.preventDefault(); nudgeReadOnly(); } return; }
      const sel = getSelection(), collapsed = sel.isCollapsed, at = offset();
      if (e.key === 'Enter' && mod) { e.preventDefault(); doTick(c); return; }
      if (e.key === 'Enter') { e.preventDefault(); if (!collapsed) document.execCommand('delete'); doSplit(rowCtx(t), offset()); return; }
      if (e.key === 'Tab') { e.preventDefault(); doDepth(c, e.shiftKey); return; }
      if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); doMove(c, e.key === 'ArrowUp' ? -1 : 1); return; }
      if (e.key === 'Backspace' && collapsed && at === 0) {
        if (!c.row.text) { e.preventDefault(); doDelete(c, true); return; }
        if (c.row.depth) { e.preventDefault(); doDepth(c, true); return; }
        if (c.i > 0) { e.preventDefault(); doMerge(c); return; }
      }
      if (e.key === 'Delete' && collapsed && at === c.row.text.length && c.it.rows[c.i + 1]) {
        e.preventDefault(); const next = rowCtx(root.querySelector('.pp-row[data-it="' + c.v + '"][data-row="' + (c.i + 1) + '"] .pp-text')); if (next) doMerge(next); return;
      }
      if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !e.shiftKey && !mod && !e.altKey) {
        const j = c.i + (e.key === 'ArrowUp' ? -1 : 1);
        if (c.it.rows[j] && (e.key === 'ArrowUp' ? at === 0 || !/\S/.test(c.row.text.slice(0, at)) || caretOnEdgeLine(t, true) : caretOnEdgeLine(t, false))) { e.preventDefault(); endTyping(); caretAt(c.v, j, Math.min(at, c.it.rows[j].text.length)); }
      }
    });
    function caretOnEdgeLine(el, top) {
      const s = getSelection(); if (!s.rangeCount) return true;
      const r = s.getRangeAt(0).getBoundingClientRect(), b = el.getBoundingClientRect();
      if (!r.height) return true;
      return top ? r.top - b.top < r.height * 0.8 : b.bottom - r.bottom < r.height * 0.8;
    }
    const onDocKey = (e) => {
      if (e.key === '/' && !(e.target.closest && e.target.closest('[contenteditable="plaintext-only"], [contenteditable="true"], input, textarea'))) { const q = root.querySelector('[data-q]'); if (q) { e.preventDefault(); q.focus(); } }
    };
    document.addEventListener('keydown', onDocKey);
    window.addEventListener('beforeunload', (e) => { if (S.queue.length || S.inflight) { flush(); e.preventDefault(); e.returnValue = ''; } });

    /* ---- live follow -------------------------------------------------------- */
    let polling = false;
    async function poll() {
      if (polling || document.visibilityState === 'hidden') return;
      polling = true;
      try {
        if (S.doc && !S.inflight && !S.queue.length) {
          const v = await T.version(S.doc.id);
          if (v.version && S.doc && v.version !== model().version && !S.inflight && !S.queue.length) await loadDoc(S.doc.id, true);
        }
      } catch (_) { /* server gone: the save state says so on the next write */ }
      polling = false;
    }
    let statePolling = false;
    async function pollState() {
      if (statePolling || document.visibilityState === 'hidden' || S.mode !== 'standalone') return;
      statePolling = true;
      try {
        const prevActive = S.active;
        const changed = await loadState();
        if (changed) {
          if (!S.doc && S.active) await switchTab(S.active);
          else if (S.active !== prevActive && S.active) await switchTab(S.active);
          else if (!root.contains(document.activeElement) || !document.activeElement.isContentEditable) render(keepCaret());
          else { const tabs = root.querySelector('.pp-shell'); if (tabs) tabs.innerHTML = tabsHtml(); }
        }
      } catch (_) {}
      statePolling = false;
    }
    const t1 = setInterval(poll, 1500), t2 = setInterval(pollState, 3000);

    (async () => {
      try {
        await loadState();
        if (S.active) { await loadDoc(S.active); scrollToCurrent(); } else { S.loading = false; render(); }
      } catch (e) { S.loading = false; render(); toast('Could not reach powerplan web: ' + (e.message || e), true); }
    })();
    render();

    return {
      state: S, render, flush: flushNow, open: openPath, switchTab,
      /** Redraw (e.g. when board links changed) without losing the caret. */
      refresh() { if (S.doc) render(keepCaret()); },
      /** Re-read the plan now (the host wrote it, or switched files). */
      reload() { return S.active ? loadDoc(S.active, true) : Promise.resolve(); },
      destroy() { clearInterval(t1); clearInterval(t2); document.removeEventListener('keydown', onDocKey); },
    };
  }

  /** The transport for `powerplan web`: same-origin JSON with the page's token. */
  function httpTransport(token) {
    const H = { 'X-PowerPlan-Token': token };
    const get = async (p) => { const r = await fetch('/api/' + p, { headers: H, cache: 'no-store' }); if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || r.statusText); return r.json(); };
    const post = async (p, body) => { const r = await fetch('/api/' + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => ({})) }; };
    return {
      state: () => get('state'),
      plan: (id) => get('plan?id=' + encodeURIComponent(id)),
      version: (id) => get('version?id=' + encodeURIComponent(id)),
      edit: (id, base, ops, tidy) => post('edit', { id, base_version: base, ops, tidy: !!tidy }),
      open: (path, agent) => post('open', { path, agent }),
      close: (id) => post('close', { id }),
    };
  }

  window.PowerPlanEditor = { mount, httpTransport, applyLocal };
})();
