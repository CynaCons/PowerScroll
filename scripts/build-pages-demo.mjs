import fs from 'node:fs';
import path from 'node:path';

const [templatePath, workspacePath, outputPath] = process.argv.slice(2);
if (!templatePath || !workspacePath || !outputPath) {
  throw new Error('Usage: node build-pages-demo.mjs TEMPLATE WORKSPACE OUTPUT');
}

const template = fs.readFileSync(templatePath, 'utf8');
const workspace = JSON.parse(fs.readFileSync(workspacePath, 'utf8'));
const safeJson = JSON.stringify(workspace, null, 2).replace(/</g, '\\u003c');
// The demo's boards were written on one day. Shift their clock at load so the
// latest change always reads as a minute or two ago: the activity panel, the
// tree's "now" marks and the agent lanes then show a team at work, not an
// archive. Runs before the app's module script, which reads the data tag.
// It removes itself first: a save writes the live page, and a saved notebook
// must keep the times it has.
const clock = `<script>(function () {
  if (document.currentScript) document.currentScript.remove();
  // The demo's Agent board opens in Lanes on a first visit: one column per
  // agent with its trail. A view the visitor picked later is kept.
  try { if (!localStorage.getItem('powerscroll-board-view')) localStorage.setItem('powerscroll-board-view', 'lanes'); } catch (e) { /* storage off */ }
  var tag = document.getElementById('powernote-data');
  try {
    var ws = JSON.parse(tag.textContent);
    var latest = 0;
    ws.sections.forEach(function (s) { s.pages.forEach(function (p) {
      if (p.board) p.board.events.forEach(function (e) { latest = Math.max(latest, e.at); });
    }); });
    var shift = Date.now() - 90000 - latest;
    if (!latest) return;
    var move = function (o, k) { if (typeof o[k] === 'number') o[k] += shift; };
    ws.sections.forEach(function (s) { s.pages.forEach(function (p) {
      if (p.board) {
        p.board.events.forEach(function (e) { move(e, 'at'); });
        p.board.cards.forEach(function (c) {
          move(c, 'createdAt'); move(c, 'updatedAt'); move(c, 'archivedAt');
          c.notes.forEach(function (n) { move(n, 'at'); });
        });
      }
      if (p.plan) { move(p.plan, 'readAt'); move(p.plan, 'fileModified'); }
    }); });
    tag.textContent = JSON.stringify(ws);
  } catch (e) { /* the notebook opens with its written times */ }
})();</script>`;
const data = `<script id="powernote-data" type="application/json">\n${safeJson}\n</script>\n${clock}`;
const existing = /<script id="powernote-data"[^>]*>[\s\S]*?<\/script>/;
const output = existing.test(template)
  ? template.replace(existing, () => data)
  : template.replace('</head>', () => `${data}\n</head>`);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, output);
