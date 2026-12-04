/**
 * Line-based Tab / Shift+Tab for list rows (REQ-TEXT-077).
 *
 * ProseMirror's own sinkListItem / liftListItem work on subtrees: lifting a
 * row makes the rows after it its children, and sinking a row carries its
 * children along. Together that meant Shift+Tab then Tab on the same lines
 * did not restore them: the rows below were adopted on the way out and
 * dragged deeper on the way back in. A selection spanning two depths also
 * lifted the wrong rows (the shared parent list, not the selected lines).
 *
 * Here every list row is one line with a depth, as the user sees it:
 *  - Tab moves each selected row one level deeper, at most one deeper than
 *    the row above it. Rows that are not selected keep their depth.
 *  - Shift+Tab moves each selected row one level out (a top-level row stays),
 *    and the rows nested under it come out with it so they stay under it.
 *    Every other row keeps its depth.
 * So Shift+Tab followed by Tab on the same lines restores them: the rows
 * below are never dragged along by the Tab.
 */
import { EditorState, TextSelection, type Transaction } from 'prosemirror-state';
import { Fragment, type Node as PMNode, type NodeType, type Attrs } from 'prosemirror-model';
import { schema, isListNode } from './schema';
import { offsetFromPos, posFromOffset } from './doc';

const n = schema.nodes;

interface Row {
  depth: number;
  itemAttrs: Attrs;
  /** The row's own blocks (its line and anything under it that is not a nested list). */
  blocks: PMNode[];
  listType: NodeType;
  listAttrs: Attrs;
  /** First row of its original list (keeps that list's start number). */
  firstOfList: boolean;
  /** Document range of the row's own text: start of its first textblock's content .. end of its last own block's content. */
  textFrom: number;
  textTo: number;
}

/** A run of adjacent sibling lists (a bullet list straight after a numbered one is one run of rows). */
interface OuterList { lists: { node: PMNode; pos: number }[]; from: number; to: number }

/** Flatten a list into rows; null when a row has a shape this model can't keep (a nested list before its text). */
function flatten(list: PMNode, pos: number, depth: number, out: Row[]): boolean {
  let itemPos = pos + 1;
  let ok = true;
  list.forEach((item, _offset, index) => {
    if (!ok) return;
    const blocks: PMNode[] = [];
    const nested: { node: PMNode; pos: number }[] = [];
    let childPos = itemPos + 1;
    let textTo = childPos;
    item.forEach((child) => {
      if (isListNode(child)) {
        nested.push({ node: child, pos: childPos });
      } else if (nested.length) {
        ok = false;
      } else {
        blocks.push(child);
        textTo = childPos + child.nodeSize - 1;
      }
      childPos += child.nodeSize;
    });
    if (!ok || !blocks.length) {
      ok = false;
      return;
    }
    out.push({
      depth,
      itemAttrs: item.attrs,
      blocks,
      listType: list.type,
      listAttrs: list.attrs,
      firstOfList: index === 0,
      textFrom: itemPos + 2,
      textTo,
    });
    for (const sub of nested) {
      if (!flatten(sub.node, sub.pos, depth + 1, out)) {
        ok = false;
        return;
      }
    }
    itemPos += item.nodeSize;
  });
  return ok;
}

/** Rebuild list nodes from rows at `depth` starting at `start`. */
function build(rows: Row[], start: number, depth: number): { nodes: PMNode[]; next: number } {
  const nodes: PMNode[] = [];
  let items: PMNode[] = [];
  let groupHead: Row | null = null;
  const flush = () => {
    if (!groupHead || !items.length) return;
    const attrs: Record<string, unknown> = { ...groupHead.listAttrs };
    if (groupHead.listType === n.ordered_list && !groupHead.firstOfList) attrs.order = 1;
    nodes.push(groupHead.listType.create(attrs, items));
    items = [];
  };
  let i = start;
  while (i < rows.length && rows[i].depth === depth) {
    const row = rows[i];
    if (!groupHead || groupHead.listType !== row.listType) {
      flush();
      groupHead = row;
    }
    const children = build(rows, i + 1, depth + 1);
    items.push(n.list_item.create(row.itemAttrs, [...row.blocks, ...children.nodes]));
    i = children.next;
  }
  flush();
  return { nodes, next: i };
}

function rowSelected(row: Row, from: number, to: number): boolean {
  // A selection ending at the very start of a line does not take that line in.
  if (to > from && to <= row.textFrom) return false;
  return from <= row.textTo && to >= row.textFrom;
}

/** The outermost list runs the selection touches (tables are left alone). */
function outerLists(state: EditorState): OuterList[] {
  const { from, to } = state.selection;
  const out: OuterList[] = [];
  state.doc.nodesBetween(from, Math.max(to, from + 1), (node, pos) => {
    if (node.type === n.table) return false;
    if (isListNode(node)) {
      if (out.length && out[out.length - 1].to > pos) return false;
      const $ = state.doc.resolve(pos);
      const parent = $.parent;
      let first = $.index();
      let start = pos;
      while (first > 0 && isListNode(parent.child(first - 1))) {
        first--;
        start -= parent.child(first).nodeSize;
      }
      const lists: { node: PMNode; pos: number }[] = [];
      let at = start;
      for (let i = first; i < parent.childCount && isListNode(parent.child(i)); i++) {
        lists.push({ node: parent.child(i), pos: at });
        at += parent.child(i).nodeSize;
      }
      out.push({ lists, from: start, to: at });
      return false;
    }
    return true;
  });
  return out;
}

/**
 * Indent (`dir` 1) or outdent (`dir` -1) the selected list rows.
 * Returns null when the selection touches no list this model can handle
 * (the caller then falls back), otherwise the transaction or false when
 * nothing would change.
 */
export function indentRows(state: EditorState, dir: 1 | -1): Transaction | false | null {
  const lists = outerLists(state);
  if (!lists.length) return null;
  const { from, to } = state.selection;

  const plans: { list: OuterList; nodes: PMNode[] }[] = [];
  let touchedAny = false;
  for (const list of lists) {
    const rows: Row[] = [];
    for (const one of list.lists) if (!flatten(one.node, one.pos, 0, rows)) return null;
    let changed = false;
    let prev = -1;
    // Rows above the current one that it sits under: their old depth and how far they moved.
    const stack: { depth: number; delta: number }[] = [];
    for (const row of rows) {
      while (stack.length && stack[stack.length - 1].depth >= row.depth) stack.pop();
      const selected = rowSelected(row, from, to);
      if (selected) touchedAny = true;
      // A selected row moves one level; on Shift+Tab the rows under it come out with it.
      let delta = 0;
      if (selected) delta = dir;
      else if (dir < 0 && stack.length) delta = stack[stack.length - 1].delta;
      const depth = Math.max(0, Math.min(row.depth + delta, prev + 1));
      stack.push({ depth: row.depth, delta: depth - row.depth });
      if (depth !== row.depth) changed = true;
      row.depth = depth;
      prev = depth;
    }
    if (changed) plans.push({ list, nodes: build(rows, 0, 0).nodes });
  }
  if (!touchedAny) return null;
  if (!plans.length) return false;

  const anchor = offsetFromPos(state.doc, state.selection.anchor);
  const head = offsetFromPos(state.doc, state.selection.head);
  const tr = state.tr;
  for (let k = plans.length - 1; k >= 0; k--) {
    const { list, nodes } = plans[k];
    tr.replaceWith(list.from, list.to, Fragment.from(nodes));
  }
  tr.setSelection(TextSelection.create(tr.doc, posFromOffset(tr.doc, anchor), posFromOffset(tr.doc, head)));
  return tr;
}
