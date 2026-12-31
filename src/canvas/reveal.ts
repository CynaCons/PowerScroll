/**
 * Live drawing: what an agent draws appears shape by shape, each fading in.
 *
 * Only the LOOK is delayed. The agent's nodes and strokes are in the stores the
 * moment its command returns, so saving, undo, search and the next agent call
 * never see a half-made drawing; this module holds back their opacity and
 * releases it one step at a time. Nothing here is saved in the notebook.
 *
 * It writes opacity straight to Konva and the DOM rather than through React, so
 * a frame of animation re-renders nothing (REQ-CANVAS-046 keeps blocks memoised).
 */
import { useCallback, useLayoutEffect, useRef, type RefObject } from 'react';
import type Konva from 'konva';
import { useCanvasStore } from '../stores/useCanvasStore';
import { useDrawStore } from '../stores/useDrawStore';
import type { CanvasNode, ShapeNodeData } from '../types/data';

/** Past this many waiting steps the pauses shrink, so a big drawing does not take minutes. */
const MAX_BACKLOG = 40;

/** How long one shape takes to fade in, and the pause before the next one starts. The feel the owner approved (REQ-AGENT-083). */
const FADE_MS = 450;
const GAP_MS = 220;

type Apply = (progress: number) => void;

const targets = new Map<string, Set<Apply>>();
const queue: string[][] = [];
const held = new Set<string>();
const running = new Map<string, number>();
let nextAt = 0;
let frame = 0;

function paint(id: string, progress: number): void {
  targets.get(id)?.forEach((apply) => apply(progress));
}

function tick(now: number): void {
  frame = 0;
  const instant = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (queue.length > 0 && now >= nextAt) {
    const live = new Set([
      ...useCanvasStore.getState().nodes.map((n) => n.id),
      ...useDrawStore.getState().strokes.map((s) => s.id),
    ]);
    let started = false;
    while (queue.length > 0 && !started) {
      for (const id of queue.shift()!) {
        held.delete(id);
        // Undone, deleted, or on a page no longer open: takes no turn.
        if (!live.has(id)) continue;
        running.set(id, now);
        started = true;
      }
    }
    nextAt = now + GAP_MS * Math.min(1, MAX_BACKLOG / Math.max(1, queue.length));
  }

  for (const [id, start] of running) {
    const t = instant ? 1 : Math.min(1, (now - start) / FADE_MS);
    if (t >= 1) running.delete(id);
    paint(id, t);
  }
  if (queue.length > 0 || running.size > 0) schedule();
}

function schedule(): void {
  if (!frame) frame = requestAnimationFrame(tick);
}

/** Queue steps behind whatever is still waiting. Ids in one step appear together. */
export function queueReveal(steps: string[][]): void {
  for (const step of steps) {
    if (step.length === 0) continue;
    queue.push(step);
    for (const id of step) {
      running.delete(id);
      held.add(id);
      paint(id, 0);
    }
  }
  schedule();
}

function register(id: string, apply: Apply): () => void {
  const set = targets.get(id) ?? new Set<Apply>();
  set.add(apply);
  targets.set(id, set);
  if (held.has(id)) apply(0);
  // Mounted mid-fade: the next frame sets the right value.
  else if (running.has(id)) { apply(0); schedule(); }
  return () => {
    set.delete(apply);
    if (set.size === 0 && targets.get(id) === set) targets.delete(id);
  };
}

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/** Fade in a Konva group that holds one node or stroke, up to `opacity`. */
export function useRevealGroup(id: string, ref: RefObject<Konva.Group>, opacity = 1): void {
  useLayoutEffect(
    () => register(id, (progress) => { ref.current?.opacity(opacity * easeOut(progress)); }),
    [id, ref, opacity],
  );
}

/** The same fade for a node's HTML overlay, which Konva's opacity does not reach. */
export function useRevealElement(id: string | undefined, element: HTMLElement): void {
  useLayoutEffect(() => {
    if (!id) return;
    return register(id, (progress) => {
      element.style.opacity = progress >= 1 ? '' : String(easeOut(progress));
    });
  }, [id, element]);
}

/** As `useRevealElement`, for an element rendered in another React root: a callback ref. */
export function useRevealRef(id: string): (element: HTMLElement | null) => void {
  const stop = useRef<(() => void) | null>(null);
  return useCallback((element) => {
    stop.current?.();
    stop.current = element
      ? register(id, (progress) => { element.style.opacity = progress >= 1 ? '' : String(easeOut(progress)); })
      : null;
  }, [id]);
}

interface Box { x0: number; y0: number; x1: number; y1: number; area: number }

function boxOf(node: CanvasNode): Box {
  const { x, y, width: w, height: h } = node;
  return { x0: Math.min(x, x + w), y0: Math.min(y, y + h), x1: Math.max(x, x + w), y1: Math.max(y, y + h), area: Math.abs(w * h) };
}

const inside = (a: Box, b: Box) => a.x0 >= b.x0 && a.x1 <= b.x1 && a.y0 >= b.y0 && a.y1 <= b.y1;

function smallestAround(boxes: { index: number; box: Box }[], x: number, y: number, pad = 0): number {
  let best = -1;
  let area = Infinity;
  for (const { index, box } of boxes) {
    if (x < box.x0 - pad || x > box.x1 + pad || y < box.y0 - pad || y > box.y1 + pad || box.area >= area) continue;
    best = index;
    area = box.area;
  }
  return best;
}

/**
 * The order a generated diagram is drawn in, the way a person would: a box with
 * the words inside it, and an arrow as soon as both its ends are there.
 */
export function diagramSteps(nodes: CanvasNode[]): string[][] {
  const linear = (n: CanvasNode) =>
    n.type === 'shape' && ['arrow', 'line'].includes((n.data as ShapeNodeData).shapeType);
  const frames = nodes.filter((n) => n.type === 'diagram');
  const links = nodes.filter(linear);
  const texts = nodes.filter((n) => n.type === 'text');
  const solids = nodes.filter((n) => n.type !== 'diagram' && n.type !== 'text' && !linear(n));
  const boxes = solids.map((n, index) => ({ index, box: boxOf(n) }));

  const boxSteps = solids.map((n) => [n.id]);
  const linkSteps = links.map((n) => [n.id]);
  const loose: string[][] = [];
  for (const text of texts) {
    const b = boxOf(text);
    const cx = (b.x0 + b.x1) / 2;
    const cy = (b.y0 + b.y1) / 2;
    const link = links.findIndex((l) => Math.hypot(l.x + l.width / 2 - cx, l.y + l.height / 2 - cy) < 24);
    const box = smallestAround(boxes, cx, cy);
    // Words in a box belong to it. In a container they may be an arrow's guard instead.
    const plain = box >= 0 && !boxes.some(({ index, box: b2 }) => index !== box && inside(b2, boxes[box].box));
    if (link >= 0 && !plain) linkSteps[link].push(text.id);
    else if (box >= 0) boxSteps[box].push(text.id);
    else loose.push([text.id]);
  }

  const after = links.map((l) => Math.max(
    smallestAround(boxes, l.x, l.y, 6),
    smallestAround(boxes, l.x + l.width, l.y + l.height, 6),
  ));
  const steps = frames.map((f) => [f.id]);
  boxSteps.forEach((step, i) => {
    steps.push(step);
    linkSteps.forEach((link, j) => { if (after[j] === i) steps.push(link); });
  });
  linkSteps.forEach((link, j) => { if (after[j] < 0) steps.push(link); });
  return [...steps, ...loose];
}
