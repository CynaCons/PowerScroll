/** Types for the vendored PowerPlan editor (powerplanEditor.js sets window.PowerPlanEditor). */
import type { PlanModel, RowOp } from '../planEdit';

export interface EditResponse { status: number; body: { error?: string; version?: string; model?: PlanModel; tidy_lines?: number } }
export interface PlanTransport {
  state(): Promise<{ tabs: Array<{ id: string; name: string; path: string; pct?: number; opened_by?: string | null; opened_at?: number }>; active: string | null; recent: unknown[] }>;
  plan(id: string): Promise<{ id: string; path: string; name: string; model: PlanModel; tidy: { needed: boolean; lines: number } }>;
  version(id: string): Promise<{ version: string | null }>;
  edit(id: string, base: string | null, ops: RowOp[], tidy: boolean): Promise<EditResponse>;
  open(path: string, agent?: string): Promise<EditResponse & { body: { tab?: { id: string } } }>;
  close(id: string): Promise<unknown>;
}
export interface BoardLink { card: number; column: string; assignee?: string | null; board?: string }
export interface KickoffResult { board: string; created: number; cards: Array<{ task: number; card: number; column: string }>; spawn: string[] }
export interface EditorOptions {
  transport: PlanTransport;
  mode?: 'standalone' | 'embedded';
  rail?: boolean;
  className?: string;
  links?: (version: string) => Record<number, BoardLink>;
  kickoff?: { boards(): Promise<Array<{ id: string; title: string }>>; run(spec: { version: string; boardId: string }): Promise<KickoffResult> };
}
export interface EditorApi {
  state: { doc: { model: PlanModel } | null; queue: unknown[]; inflight: boolean };
  render(): void;
  refresh(): void;
  reload(): Promise<void>;
  flush(): Promise<void>;
  destroy(): void;
}
declare global {
  interface Window {
    PowerPlanEditor: { mount(root: HTMLElement, options: EditorOptions): EditorApi };
  }
}
