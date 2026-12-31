/**
 * Prototype controls for live drawing. Only in builds made with
 * VITE_LIVE_DRAW=1, never in a release.
 */
import { useEffect, useRef, useState } from 'react';
import { runBridgeCommand } from '../bridge/commands';
import type { DrawResult } from '../bridge/protocol';
import { diagramSteps, finishReveal, queueReveal, useRevealStore } from '../canvas/reveal';
import { useCanvasStore } from '../stores/useCanvasStore';
import { useDrawStore } from '../stores/useDrawStore';
import { useWorkspaceStore } from '../stores/useWorkspaceStore';
import { RULES, loadSample, streamItems } from './askClaude';
import { LANES, NOTES, SYSTEM } from './drawings';
import './LiveDrawPanel.css';

type Message = { role: 'user' | 'assistant'; content: string };
/** Room kept clear of the panel on the right when fitting the view. */
const PANEL = 296;

/** Show a page area beside the panel, before anything is drawn in it. */
function lookAt(x: number, y: number, w: number, h: number) {
  const area = document.querySelector('[data-testid="canvas-container"]');
  if (!area) return;
  const wide = area.clientWidth > 700;
  const cw = area.clientWidth - (wide ? PANEL : 0);
  const top = wide ? 0 : area.clientHeight * 0.48;
  const ch = area.clientHeight - top - 70;
  const scale = Math.min((cw - 60) / w, (ch - 60) / h, 1.25);
  useCanvasStore.getState().setViewport({
    scale, x: (cw - w * scale) / 2 - x * scale, y: top + Math.max(30, (ch - h * scale) / 2) - y * scale,
  });
}

function lookAtAll() {
  const { nodes } = useCanvasStore.getState();
  if (nodes.length === 0) return;
  const xs = nodes.flatMap((n) => [n.x, n.x + n.width]);
  const ys = nodes.flatMap((n) => [n.y, n.y + n.height]);
  const x = Math.min(...xs);
  const y = Math.min(...ys);
  lookAt(x, y, Math.max(...xs) - x, Math.max(...ys) - y);
}

function clearPage() {
  finishReveal();
  useCanvasStore.setState({ nodes: [], selectedNodeIds: [] });
  useDrawStore.setState({ strokes: [], selectedStrokeIds: [] });
  useWorkspaceStore.getState().markDirty();
}

export function LiveDrawPanel() {
  const { fadeMs, gapMs, style, waiting, configure } = useRevealStore();
  const hasContent = useCanvasStore((s) => s.nodes.length > 0);
  const [open, setOpen] = useState(true);
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [sample, setSample] = useState<Awaited<ReturnType<typeof loadSample>>>(null);
  const drawing = useRef<{ id?: string; system?: boolean; talk: Message[] }>({ talk: [] });
  const stop = useRef<AbortController | null>(null);

  useEffect(() => {
    const ws = useWorkspaceStore.getState();
    ws.updateSettings({ backgroundMode: 'grid' });
    void loadSample().then((s) => setSample(() => s));
    return () => stop.current?.abort();
  }, []);

  const fresh = () => {
    stop.current?.abort();
    clearPage();
    setNote('');
    drawing.current = { talk: [] };
  };

  const lanes = async () => {
    fresh();
    await runBridgeCommand('create_diagram', { source: LANES, format: 'plantuml', title: 'A sensor reading' });
    lookAtAll();
  };
  const system = async () => {
    fresh();
    const r = (await runBridgeCommand('draw', { items: SYSTEM })) as DrawResult;
    drawing.current = { id: r.drawingId, system: true, talk: [] };
    lookAtAll();
  };
  const notes = async () => {
    if (!drawing.current.system) await system();
    await runBridgeCommand('draw', { drawingId: drawing.current.id, items: NOTES });
    drawing.current.system = false;
    lookAtAll();
  };
  const again = () => {
    finishReveal();
    queueReveal(diagramSteps(useCanvasStore.getState().nodes, useDrawStore.getState().strokes));
  };

  const askClaude = async () => {
    if (!sample || !ask.trim()) return;
    const more = drawing.current.talk.length > 0;
    if (!more) {
      fresh();
      lookAt(0, 40, 1100, 620);
    }
    const control = new AbortController();
    stop.current = control;
    const mine = drawing.current;
    const messages: Message[] = [...mine.talk, { role: 'user', content: more ? ask : `${RULES}\n\nDraw this: ${ask}` }];
    let count = 0;
    let line: Promise<unknown> = Promise.resolve();
    setBusy(true);
    setNote('Claude is thinking');
    try {
      const text = await streamItems(sample, messages, control.signal, (item) => {
        // One at a time: the first call's drawing id is needed by the second.
        line = line.then(async () => {
          if (control.signal.aborted) return;
          try {
            const r = (await runBridgeCommand('draw', { drawingId: mine.id, items: [item] })) as DrawResult;
            mine.id = r.drawingId;
            setNote(`Claude is drawing, ${++count} so far`);
          } catch (err) {
            console.warn('[live draw] skipped', item, err);
          }
        });
      });
      await line;
      mine.talk = [...messages, { role: 'assistant', content: text }];
      setAsk('');
      setNote(count > 0 ? `Claude drew ${count} shapes. Ask for a change to go on.` : 'Nothing could be drawn from that answer. Try again.');
    } catch (err) {
      const code = (err as { code?: string })?.code;
      setNote(control.signal.aborted ? 'Stopped.' : code === 'rate_limited' ? 'Too many requests. Try again in a minute.' : 'Claude could not answer. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside className="live-draw" data-testid="live-draw-panel" aria-label="Live drawing prototype">
      <header>
        <h2>Live drawing prototype</h2>
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? 'Hide' : 'Show'}</button>
      </header>
      {open && (
        <>
          {sample && (
            <>
              <h3>Ask Claude to draw</h3>
              <textarea
                id="live-draw-ask"
                aria-label="What Claude should draw"
                placeholder="How a coffee order moves through a cafe"
                value={ask}
                onChange={(e) => setAsk(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!busy) void askClaude(); } }}
              />
              {busy
                ? <button type="button" onClick={() => stop.current?.abort()}>Stop</button>
                : <button type="button" className="go" disabled={!ask.trim()} onClick={() => void askClaude()}>Draw</button>}
            </>
          )}
          {note && <p role="status">{note}</p>}
          <h3>Ready-made drawings</h3>
          <div className="live-draw__stack">
            <button type="button" disabled={busy} onClick={() => void lanes()}>Diagram with lanes</button>
            <button type="button" disabled={busy} onClick={() => void system()}>Free drawing on the canvas</button>
            <button type="button" disabled={busy} onClick={() => void notes()}>Pen notes on that drawing</button>
          </div>
          <h3>How it feels</h3>
          <div className="live-draw__row">
            <button type="button" className={style === 'fade' ? 'on' : ''} aria-pressed={style === 'fade'} onClick={() => configure({ style: 'fade' })}>Fade in</button>
            <button type="button" className={style === 'trace' ? 'on' : ''} aria-pressed={style === 'trace'} onClick={() => configure({ style: 'trace' })}>Trace lines</button>
          </div>
          <label>Fade time <output>{fadeMs} ms</output>
            <input type="range" min={0} max={1500} step={50} value={fadeMs} onChange={(e) => configure({ fadeMs: Number(e.target.value) })} />
          </label>
          <label>Time between shapes <output>{gapMs} ms</output>
            <input type="range" min={0} max={1000} step={20} value={gapMs} onChange={(e) => configure({ gapMs: Number(e.target.value) })} />
          </label>
          <h3>{waiting > 0 ? `${waiting} waiting in the queue` : 'Playback'}</h3>
          <div className="live-draw__row">
            <button type="button" disabled={!hasContent} onClick={again}>Play again</button>
            {waiting > 0
              ? <button type="button" onClick={finishReveal}>Show all</button>
              : <button type="button" disabled={!hasContent || busy} onClick={fresh}>Clear</button>}
          </div>
        </>
      )}
    </aside>
  );
}
