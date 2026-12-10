import { useCallback, useEffect, useRef, useState } from 'react';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { useSearchStore } from '../../stores/useSearchStore';
import { getHandleForPlan, setHandleForPlan } from '../../utils/fileHandleStore';
import { ownerChecks, parsePlan } from '../../plan/planParser';
import { applyOps, planModel, planVersion, type RowOp } from '../../plan/planEdit';
import { boardDrift, kickoff, kickoffBoards, moveCardsToDone, planLinks } from '../../plan/planBoard';
import type { EditorApi, EditResponse, PlanTransport } from '../../plan/editor/powerplanEditor';
import type { Page } from '../../types/data';
import '../../plan/editor/powerplanEditor.js';
import '../../plan/editor/powerplanEditor.css';
import './PlanView.css';

/** How often a linked PLAN.md is looked at for changes while the plan page is open (REQ-PLAN-005). */
export const PLAN_REREAD_MS = 3000;
const DEFAULT_PLAN_TITLE = 'Untitled Plan';

type LinkState = 'none' | 'linked' | 'needs-permission' | 'snapshot';
type Mode = 'read' | 'readwrite';

interface PickerWindow {
  showOpenFilePicker?: (options?: unknown) => Promise<FileSystemFileHandle[]>;
}
interface PermissionHandle {
  queryPermission?: (options: { mode: Mode }) => Promise<PermissionState>;
  requestPermission?: (options: { mode: Mode }) => Promise<PermissionState>;
  createWritable?: () => Promise<{ write(data: string): Promise<void>; close(): Promise<void> }>;
}

// Handles survive a reload through IndexedDB; this map keeps them for the session even
// where IndexedDB refuses one (and lets tests hand in a stand-in handle).
const sessionHandles = new Map<string, FileSystemFileHandle>();

async function permission(handle: FileSystemFileHandle, ask: boolean, mode: Mode = 'read'): Promise<PermissionState> {
  const h = handle as unknown as PermissionHandle;
  try {
    if (ask && h.requestPermission) return await h.requestPermission({ mode });
    if (h.queryPermission) return await h.queryPermission({ mode });
  } catch {
    return 'denied';
  }
  return 'granted';
}

function findPlanPage(pageId: string): { page: Page; sectionId: string } | null {
  const { workspace } = useWorkspaceStore.getState();
  for (const section of workspace.sections) {
    const page = section.pages.find((item) => item.id === pageId);
    if (page) return page.kind === 'plan' ? { page, sectionId: section.id } : null;
  }
  return null;
}

export function PlanView() {
  const page = useWorkspaceStore((state) => {
    for (const section of state.workspace.sections) {
      const found = section.pages.find((item) => item.id === state.activePageId);
      if (found) return found;
    }
    return null;
  });
  const updatePlan = useWorkspaceStore((state) => state.updatePlan);
  const pageId = page?.id ?? '';
  const source = page?.plan?.source ?? '';
  const hasSource = !!source;
  const [link, setLink] = useState<LinkState>('none');
  const [error, setError] = useState<string | null>(null);
  const handleRef = useRef<FileSystemFileHandle | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorApi | null>(null);

  const store = useCallback((text: string, fileName: string, modified: number) => {
    if (!pageId) return;
    updatePlan(pageId, (current) => ({ ...current, source: text, fileName, readAt: Date.now(), fileModified: modified }));
    // A page still called "Untitled Plan" takes the plan's own title the first time a file is read.
    const { workspace, renamePage } = useWorkspaceStore.getState();
    const section = workspace.sections.find((item) => item.pages.some((entry) => entry.id === pageId));
    const own = section?.pages.find((entry) => entry.id === pageId);
    const title = parsePlan(text).title;
    if (section && own?.title === DEFAULT_PLAN_TITLE && title) renamePage(section.id, pageId, title);
  }, [pageId, updatePlan]);

  /** Read the linked file when it changed since the last read. */
  const reread = useCallback(async (force = false) => {
    const handle = handleRef.current;
    if (!handle) return;
    const state = await permission(handle, false);
    if (state !== 'granted') {
      setLink('needs-permission');
      return;
    }
    try {
      const file = await handle.getFile();
      setLink('linked');
      setError(null);
      const current = findPlanPage(pageId)?.page.plan;
      if (!force && current && current.fileModified === file.lastModified && current.fileName === file.name) return;
      store(await file.text(), file.name, file.lastModified);
    } catch (reason) {
      setError(`Could not read ${handle.name}: ${(reason as Error)?.message ?? 'unknown error'}`);
    }
  }, [pageId, store]);

  /** The plan text as it is now: the linked file when it can be read, else the notebook's copy. */
  const currentText = useCallback(async (): Promise<string> => {
    const handle = handleRef.current;
    if (handle && (await permission(handle, false)) === 'granted') {
      const file = await handle.getFile();
      return file.text();
    }
    return findPlanPage(pageId)?.page.plan?.source ?? '';
  }, [pageId]);

  /** Write the plan (REQ-PLAN-011): the linked file when there is one, always the notebook's copy. */
  const writeText = useCallback(async (text: string): Promise<string | null> => {
    const handle = handleRef.current;
    const name = findPlanPage(pageId)?.page.plan?.fileName ?? 'PLAN.md';
    if (handle) {
      if ((await permission(handle, false, 'readwrite')) !== 'granted'
        && (await permission(handle, true, 'readwrite')) !== 'granted') {
        return `PowerScroll may not write ${handle.name}. Allow editing when the browser asks, or press Reconnect.`;
      }
      const writable = await (handle as unknown as PermissionHandle).createWritable?.();
      if (!writable) return 'This browser cannot write files.';
      await writable.write(text);
      await writable.close();
      const file = await handle.getFile();
      store(text, file.name, file.lastModified);
      return null;
    }
    store(text, name, Date.now());
    return null;
  }, [pageId, store]);

  // Find this page's linked file, if any.
  useEffect(() => {
    let cancelled = false;
    handleRef.current = null;
    setError(null);
    setLink(findPlanPage(pageId)?.page.plan?.source ? 'snapshot' : 'none');
    (async () => {
      const handle = sessionHandles.get(pageId) ?? await getHandleForPlan(pageId);
      if (cancelled || !handle) return;
      handleRef.current = handle;
      sessionHandles.set(pageId, handle);
      await reread();
      void editor.current?.reload();
    })();
    return () => { cancelled = true; };
  }, [pageId, reread]);

  // Re-read the linked file every few seconds while this page is shown and the tab is visible.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.hidden || !handleRef.current) return;
      void reread();
    }, PLAN_REREAD_MS);
    const onVisible = () => { if (!document.hidden) void reread(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [reread]);

  // The editor (REQ-PLAN-010): mounted once per page while the page has a plan.
  useEffect(() => {
    if (!hasSource || !host.current || !pageId) return;
    const fileName = () => findPlanPage(pageId)?.page.plan?.fileName ?? 'PLAN.md';
    const transport: PlanTransport = {
      state: async () => ({ tabs: [{ id: pageId, name: fileName(), path: fileName() }], active: pageId, recent: [] }),
      // Reads come from the notebook's copy, which the 3 s re-read keeps in step with the
      // file; only a write reads the file itself, to catch a change made since (409).
      plan: async () => {
        const text = findPlanPage(pageId)?.page.plan?.source ?? '';
        return { id: pageId, path: fileName(), name: fileName(), model: planModel(text), tidy: { needed: false, lines: 0 } };
      },
      version: async () => ({ version: planVersion(findPlanPage(pageId)?.page.plan?.source ?? '') }),
      edit: async (_id, base, ops: RowOp[]): Promise<EditResponse> => {
        let text: string;
        try { text = await currentText(); } catch (e) { return { status: 400, body: { error: (e as Error).message } }; }
        if (base && planVersion(text) !== base) {
          return { status: 409, body: { error: 'the plan changed on disk', version: planVersion(text), model: planModel(text) } };
        }
        let next: string;
        try { next = ops.length ? applyOps(text, ops) : text; } catch (e) { return { status: 400, body: { error: (e as Error).message } }; }
        try {
          const problem = await writeText(next);
          if (problem) return { status: 403, body: { error: problem } };
        } catch (e) { return { status: 400, body: { error: `Could not write: ${(e as Error).message}` } }; }
        return { status: 200, body: { version: planVersion(next), model: planModel(next) } };
      },
      open: async () => ({ status: 400, body: { error: 'Open another file with the button above.' } }),
      close: async () => ({}),
    };
    const api = window.PowerPlanEditor.mount(host.current, {
      transport, mode: 'embedded', rail: false, className: 'plan-editor-host',
      links: (version) => planLinks(fileName())[version] ?? {},
      kickoff: {
        boards: async () => kickoffBoards(),
        run: async ({ version, boardId }) => {
          const text = await currentText();
          const out = kickoff(text, fileName(), version, boardId, findPlanPage(pageId)?.sectionId ?? null);
          api.refresh();
          return out;
        },
      },
    });
    editor.current = api;
    // The app's theme, not the OS's: plan pages stay light unless PowerScroll is dark.
    const el = host.current;
    const theme = () => { el.dataset.theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'; };
    theme();
    const watch = new MutationObserver(theme);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { watch.disconnect(); api.destroy(); editor.current = null; el.innerHTML = ''; };
  }, [pageId, hasSource, currentText, writeText]);

  // Rows follow their cards (REQ-PLAN-016): redraw the chips when a board changes, tick tasks
  // whose cards reached Done, and move cards of ticked tasks to Done.
  useEffect(() => {
    if (!pageId) return;
    let busy = false;
    let lastBoards = '';
    const check = async () => {
      const api = editor.current;
      const own = findPlanPage(pageId);
      if (!api || !own?.page.plan?.source || busy) return;
      // Look again when a board or the plan changed.
      const boards = JSON.stringify(planLinks(own.page.plan.fileName ?? 'PLAN.md')) + planVersion(own.page.plan.source);
      if (boards === lastBoards) return;
      lastBoards = boards;
      busy = true;
      try {
        const text = await currentText();
        const drift = boardDrift(text, own.page.plan.fileName ?? 'PLAN.md');
        if (drift.toDone.length) moveCardsToDone(drift.toDone);
        if (drift.tick.length && planModel(text).editable) {
          const res = await (async () => {
            try { return await writeText(applyOps(text, drift.tick)); } catch (e) { return (e as Error).message; }
          })();
          if (res) setError(`Could not tick the plan from the board: ${res}`);
          await api.reload();
        }
        api.refresh();
      } finally {
        busy = false;
      }
    };
    void check();
    return useWorkspaceStore.subscribe(() => { void check(); });
  }, [pageId, hasSource, currentText, writeText]);

  // Search result "Plan v0.97.0": the editor opens on the current iteration; clear the reveal.
  const searchReveal = useSearchStore((state) => state.reveal);
  useEffect(() => {
    if (!searchReveal || searchReveal.kind !== 'card' || searchReveal.pageId !== pageId) return;
    useSearchStore.getState().setReveal(null);
    const api = editor.current;
    if (!api) return;
    const st = api.state as unknown as { open: Record<string, Set<string>>; active: string };
    (st.open[st.active] ??= new Set()).add(searchReveal.id);
    api.render();
    requestAnimationFrame(() => {
      host.current?.querySelector(`[data-card="${CSS.escape(searchReveal.id)}"]`)?.scrollIntoView({ block: 'start' });
    });
  }, [searchReveal, pageId]);

  const openFile = async () => {
    const picker = (window as unknown as PickerWindow).showOpenFilePicker;
    if (!picker) {
      fileInput.current?.click();
      return;
    }
    try {
      const [handle] = await picker({
        multiple: false,
        types: [{ description: 'Plan', accept: { 'text/markdown': ['.md', '.markdown', '.txt'] } }],
      });
      if (!handle) return;
      handleRef.current = handle;
      sessionHandles.set(pageId, handle);
      void setHandleForPlan(pageId, handle);
      await reread(true);
      void editor.current?.reload();
    } catch (reason) {
      if ((reason as Error)?.name !== 'AbortError') setError(`Could not open the file: ${(reason as Error)?.message ?? 'unknown error'}`);
    }
  };

  const onFallbackFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    store(await file.text(), file.name, file.lastModified);
    setLink('snapshot');
    void editor.current?.reload();
  };

  const reconnect = async () => {
    const handle = handleRef.current;
    if (!handle) return;
    if ((await permission(handle, true, 'readwrite')) === 'granted') {
      await reread(true);
      void editor.current?.reload();
    }
  };

  if (!page) return null;

  const plan = parsePlan(source);
  const checks = ownerChecks(plan);
  const fileName = page.plan?.fileName ?? 'PLAN.md';
  const linkLabel = link === 'linked'
    ? `${fileName} · linked`
    : link === 'needs-permission'
      ? `${fileName} · paused`
      : source ? `${fileName} · snapshot` : '';

  return (
    <div className="plan-view" data-testid="plan-view" data-link={link}>
      <input ref={fileInput} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" hidden
        data-testid="plan-file-input" onChange={onFallbackFile} />
      <header className="plan-view__bar">
        <span className="plan-view__name" data-testid="plan-title">{plan.title || page.title}</span>
        {checks.length > 0 && (
          <span className="plan-need" data-testid="plan-need" title={checks.map((c) => `${c.iteration.version}: ${c.task.text}`).join('\n')}>
            {checks.length} need{checks.length === 1 ? 's' : ''} you
          </span>
        )}
        <span className="plan-view__sp" />
        {linkLabel && <span className="plan-badge" data-testid="plan-link"
          title={link === 'snapshot' ? 'Edits are kept in this notebook; the file is not written.' : link === 'linked' ? 'Edits are written to the file.' : undefined}>{linkLabel}</span>}
        {link === 'needs-permission' && (
          <button type="button" className="plan-button" data-testid="plan-reconnect" onClick={reconnect}>Reconnect</button>
        )}
        <button type="button" className="plan-button" data-testid="plan-open" onClick={openFile}>
          {source ? 'Open another file' : 'Open PLAN.md'}
        </button>
      </header>

      {error && <div className="plan-error" data-testid="plan-error" role="alert">{error}</div>}

      {!source ? (
        <div className="plan-empty" data-testid="plan-empty">
          <h2>Show a PLAN.md here</h2>
          <p>Open a project&apos;s PLAN.md or a pln_*.md plan to edit it in place: type in a task, Enter for a new one,
            Tab for a subtask. In Chrome and Edge the file stays linked, edits are written back to it, and the page
            follows it as agents tick tasks.</p>
          <button type="button" className="plan-button plan-button--primary" onClick={openFile} data-testid="plan-open-empty">Open PLAN.md</button>
        </div>
      ) : (
        <div className="plan-editor-host" ref={host} data-testid="plan-editor" />
      )}
    </div>
  );
}
