/**
 * Plan page <-> this notebook's Agent Boards (REQ-PLAN-014..016).
 *
 * Kick-off puts one card per task of an iteration on a board page of the notebook. Each card's
 * description ends with a marker line, the same one PowerSpawn's kickoff_plan writes, so either
 * tool finds the link again and the plan can follow the board:
 *
 *     PowerPlan: PLAN.md · v0.12.1 · task 3
 *
 * PowerSpawn writes the file's absolute path there; the plan page only knows the file name,
 * so links match on the name.
 */
import { useWorkspaceStore } from '../stores/useWorkspaceStore';
import { boardCreate, cardCreate, cardMove } from '../bridge/boardCommands';
import type { BoardCard, Page } from '../types/data';
import { iterationTasks, planModel } from './planEdit';

export const PLAN_ACTOR = 'powerplan';
const MARKER_RE = /^PowerPlan:\s*(.+?)\s*·\s*(v[\w.-]+)\s*·\s*task\s+(\d+)\s*$/m;
const OWNER_RE = /^Owner (request|report)/i;
const AGENT_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;

export interface PlanLink { card: number; column: string; assignee: string | null; board: string; boardId: string; cardId: string }

const baseName = (path: string) => path.split(/[\\/]/).pop() ?? path;

export function marker(fileName: string, version: string, task: number): string {
  return `PowerPlan: ${fileName} · ${version} · task ${task}`;
}

export function parseMarker(text: string): { file: string; version: string; task: number } | null {
  const m = MARKER_RE.exec(text || '');
  return m ? { file: baseName(m[1]), version: m[2], task: Number(m[3]) } : null;
}

function boardPages(): Array<{ page: Page; sectionId: string }> {
  const { workspace } = useWorkspaceStore.getState();
  return workspace.sections.flatMap((section) =>
    section.pages.filter((page) => page.kind === 'board' && page.board).map((page) => ({ page, sectionId: section.id })));
}

/** Every live card linked to this plan file: version -> task -> link. */
export function planLinks(fileName: string): Record<string, Record<number, PlanLink>> {
  const out: Record<string, Record<number, PlanLink>> = {};
  if (!fileName) return out;
  for (const { page } of boardPages()) {
    for (const card of page.board!.cards as BoardCard[]) {
      if (card.archivedAt) continue;
      const mk = parseMarker(card.description);
      if (!mk || mk.file !== baseName(fileName)) continue;
      (out[mk.version] ??= {})[mk.task] = {
        card: card.number, column: card.column, assignee: card.assignee ?? null,
        board: page.title, boardId: page.id, cardId: card.id,
      };
    }
  }
  return out;
}

export function kickoffBoards(): Array<{ id: string; title: string }> {
  return boardPages().map(({ page }) => ({ id: page.id, title: page.title }));
}

/** One card per task not yet on the board; a new board page when boardId is empty. */
export function kickoff(source: string, fileName: string, version: string, boardId: string, sectionId: string | null) {
  const model = planModel(source);
  const it = model.units.flatMap((u) => u.iterations).find((x) => x.version === version);
  if (!it) throw new Error(`No iteration ${version} in ${fileName}`);
  const tasks = iterationTasks(source, version);
  if (!tasks.length) throw new Error(`${version} has no tasks to kick off`);
  let board = boardId;
  let boardTitle = kickoffBoards().find((b) => b.id === boardId)?.title ?? '';
  if (!board) {
    const made = boardCreate({ actor: PLAN_ACTOR, title: `${it.version} ${it.title}`.slice(0, 80), ...(sectionId ? { sectionId } : {}) });
    board = made.boardId;
    boardTitle = made.title;
  }
  const existing = planLinks(fileName)[version] ?? {};
  const labels = [it.version, ...(it.wp ? [it.wp] : []), 'plan'];
  const cards: Array<{ task: number; card: number; column: string }> = [];
  let created = 0;
  for (const task of tasks) {
    const have = existing[task.index];
    if (have && have.boardId === board) { cards.push({ task: task.index, card: have.card, column: have.column }); continue; }
    if (have) { cards.push({ task: task.index, card: have.card, column: have.column }); continue; }
    const owner = OWNER_RE.test(task.text) && !task.done;
    const column = task.done ? 'done' : 'todo';
    const who = owner ? '' : (task.agent ?? model.agent ?? '');
    const description = [`${it.version} — ${it.title}`, it.goal ? `Goal: ${it.goal}` : '', '', marker(fileName, it.version, task.index)]
      .filter((line, i) => line || i === 2).join('\n');
    const entry = cardCreate({
      actor: PLAN_ACTOR, boardId: board, title: task.text.slice(0, 200) || `Task ${task.index}`, description, column, labels,
      checklist: task.subtasks.map((s) => ({ text: s.text.slice(0, 200), done: s.done })),
      assignee: AGENT_RE.test(who) ? who : '',
    }) as { number: number };
    if (owner) cardMove({ actor: PLAN_ACTOR, boardId: board, card: entry.number, to: 'waiting', question: task.text.slice(0, 300) });
    cards.push({ task: task.index, card: entry.number, column: owner ? 'waiting' : column });
    created++;
  }
  const spawn = cards.filter((c) => c.column === 'todo').map((c) => {
    const task = tasks[c.task - 1];
    const agent = task.agent ?? model.agent ?? 'worker';
    const kind = agent.startsWith('codex') ? 'codex' : agent.startsWith('gemini') ? 'gemini_cli' : 'claude';
    return `spawn_${kind}(name="${agent}", prompt="...", plan="<path>/${fileName}", plan_iteration="${it.version}", `
      + `plan_task=${c.task}, board="${boardTitle}", board_port=41777, board_card=${c.card})`;
  });
  return { board: boardTitle, boardId: board, created, cards, spawn };
}

/**
 * What the board says the plan should change (REQ-PLAN-016): a card in Done ticks its task
 * (with the card's assignee as agent tag); a ticked task moves its card to Done.
 */
export function boardDrift(source: string, fileName: string) {
  const links = planLinks(fileName);
  const tick: Array<{ op: 'tick'; version: string; row: number; done: true; expect: string; agent?: string }> = [];
  const toDone: PlanLink[] = [];
  const model = planModel(source);
  for (const it of model.units.flatMap((u) => u.iterations)) {
    const byTask = links[it.version];
    if (!byTask) continue;
    let n = 0;
    it.rows.forEach((row, i) => {
      if (row.depth) return;
      n++;
      const link = byTask[n];
      if (!link) return;
      if (link.column === 'done' && !row.done) {
        tick.push({ op: 'tick', version: it.version, row: i, done: true, expect: row.text,
          ...(link.assignee && AGENT_RE.test(link.assignee) && !row.agent ? { agent: link.assignee } : {}) });
      } else if (row.done && link.column !== 'done') {
        toDone.push(link);
      }
    });
  }
  return { tick, toDone };
}

export function moveCardsToDone(links: PlanLink[]): void {
  for (const link of links) cardMove({ actor: PLAN_ACTOR, boardId: link.boardId, card: link.card, to: 'done' });
}
