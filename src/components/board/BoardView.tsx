import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, ChevronRight, Clock, Plus } from 'lucide-react';
import type { BoardCard, BoardColumnId, BoardData } from '../../types/data';
import {
  BOARD_COLUMNS,
  clearDone,
  createCard,
  liveCards,
  moveCard,
  restoreCard,
  updateCard,
} from '../../board/boardOps';
import { boardLabelColors, confirmStart, dependencyLines, displayName, labelColor, relativeTime, workableColumn } from './boardUi';
import { LabelColorsContext } from './labelColors';
import { RecentChangesContext } from './recentChanges';
import { BoardMenu } from './BoardMenu';
import {
  isRecent,
  lastChanges,
  RECENT_DEFAULT,
  RECENT_WINDOWS,
  recentSince,
  recentWindow,
  type RecentWindow,
} from '../../board/recent';
import {
  AGENT_ACTIVE_MS,
  AGENT_QUIET_MS,
  AGENT_TICK_MS,
  useAgentPresenceStore,
} from '../../stores/useAgentPresenceStore';
import { useWorkspaceStore } from '../../stores/useWorkspaceStore';
import { ActivityPanel, readActivityCollapsed, writeActivityCollapsed } from './ActivityPanel';
import { agentChips, AgentsStrip } from './AgentsStrip';
import { BoardColumn, type CardLanding } from './BoardColumn';
import { BoardCardFace } from './BoardCardFace';
import { BoardTree } from './BoardTree';
import { AgentLanes } from './AgentLanes';
import { agentLanes, scopeLanes } from '../../board/agentLanes';

/** Lanes fold away agents with no sign of life for this long while Recent is off (REQ-BOARD-075). */
const LANES_ACTIVE_MS = 24 * 60 * 60_000;
import type { TreeAgent } from '../../board/treeLayout';
import { CardOverlay } from './CardOverlay';
import { useSearchStore } from '../../stores/useSearchStore';
import { boardLabels } from './CardProperties';
import { LabelFilter } from './LabelFilter';
import { QuestionPrompt } from './QuestionPrompt';
import { boardLanes, inLane, relabel } from './lanes';
import './BoardView.css';

const LIST_BREAK = '\n';
const ACTOR = 'you';
const VIEW_KEY = 'powerscroll-board-view';
const RECENT_KEY = 'powerscroll-board-recent';
const VISIT_KEY = 'powerscroll-board-visit:';


interface RecentPref {
  on: boolean;
  window: RecentWindow;
}

// Like the view mode, the Recent filter and its window are a device preference (REQ-BOARD-073).
function readRecent(): RecentPref {
  try {
    const raw = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '{}') as Partial<RecentPref>;
    const window = RECENT_WINDOWS.some((item) => item.id === raw.window) ? raw.window as RecentWindow : RECENT_DEFAULT;
    return { on: raw.on === true, window };
  } catch {
    return { on: false, window: RECENT_DEFAULT };
  }
}

function writeRecent(pref: RecentPref) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(pref));
  } catch {
    // not kept
  }
}

/** When this board was last left in this browser, or null for a first visit. */
function readVisit(pageId: string): number | null {
  try {
    const at = Number(localStorage.getItem(VISIT_KEY + pageId));
    return Number.isFinite(at) && at > 0 ? at : null;
  } catch {
    return null;
  }
}

function writeVisit(pageId: string, at: number) {
  try {
    localStorage.setItem(VISIT_KEY + pageId, String(at));
  } catch {
    // not kept
  }
}

type BoardViewMode = 'cards' | 'tree' | 'lanes';

// A device preference, so it lives in localStorage and not in the notebook.
function readViewMode(): BoardViewMode {
  try {
    const saved = localStorage.getItem(VIEW_KEY);
    return saved === 'tree' || saved === 'lanes' ? saved : 'cards';
  } catch {
    return 'cards';
  }
}

function writeViewMode(mode: BoardViewMode) {
  try {
    localStorage.setItem(VIEW_KEY, mode);
  } catch {
    // private mode: the choice just lasts this session
  }
}

interface DragState {
  active: boolean;
  cardId: string;
  startX: number;
  startY: number;
  /** Pointer now, and where on the card it was grabbed, for the floating copy. */
  x: number;
  y: number;
  grabX: number;
  grabY: number;
  width: number;
  height: number;
  /** The lane the card was picked up in (REQ-BOARD-045). */
  lane: string;
}

interface DropState {
  column: BoardColumnId;
  lane: string;
  index: number;
}

interface QuestionDrop {
  cardId: string;
  column: BoardColumnId;
  index: number;
  /** New labels when the card also changed lane. */
  labels?: string[];
}

function cardsIn(cards: BoardCard[], column: BoardColumnId): BoardCard[] {
  return cards
    .filter((card) => card.column === column)
    .sort((left, right) => left.order - right.order);
}

export function BoardView() {
  const page = useWorkspaceStore((state) => state.getActivePage());
  const updateBoard = useWorkspaceStore((state) => state.updateBoard);
  const connected = useAgentPresenceStore((state) => state.connected);
  const presenceSeen = useAgentPresenceStore((state) => state.presenceSeen);
  const actors = useAgentPresenceStore((state) => state.actors);
  const left = useAgentPresenceStore((state) => state.left);
  const now = useAgentPresenceStore((state) => state.now);
  // Two independent filters (REQ-BOARD-079): a time window ("All time" or a Recent window) and Needs me.
  const [recentOn, setRecentOn] = useState(() => readRecent().on);
  const [recentWindowId, setRecentWindowId] = useState<RecentWindow>(() => readRecent().window);
  const [needsMe, setNeedsMe] = useState(false);
  const chooseTime = (id: RecentWindow | 'all') => {
    const on = id !== 'all';
    const window = on ? id : recentWindowId;
    setRecentOn(on);
    setRecentWindowId(window);
    writeRecent({ on, window });
  };
  const pageId = page?.id ?? '';
  // Read before this visit's effects run, so leaving (and StrictMode's rehearsal) cannot overwrite it.
  const lastVisit = useMemo(() => (pageId ? readVisit(pageId) : null), [pageId]);
  useEffect(() => {
    if (!pageId) return undefined;
    const leave = () => writeVisit(pageId, Date.now());
    window.addEventListener('pagehide', leave);
    return () => {
      window.removeEventListener('pagehide', leave);
      leave();
    };
  }, [pageId]);
  const [viewMode, setViewMode] = useState<BoardViewMode>(readViewMode);
  // Label filter per board page, for this session only (not saved in the notebook).
  const [labelFilters, setLabelFilters] = useState<Record<string, string[]>>({});
  // Collapsed lanes per board page, for this session only (REQ-BOARD-044).
  const [collapsedLanes, setCollapsedLanes] = useState<Record<string, string[]>>({});
  const [spotlight, setSpotlight] = useState<string | null>(null);
  const [activityCollapsed, setActivityCollapsed] = useState(readActivityCollapsed);
  const [showArchived, setShowArchived] = useState(false);
  const [opened, setOpened] = useState<BoardCard | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [drop, setDrop] = useState<DropState | null>(null);
  const [landing, setLanding] = useState<CardLanding | null>(null);
  const cancelledDrag = useRef(false);
  const [questionDrop, setQuestionDrop] = useState<QuestionDrop | null>(null);
  const [flashing, setFlashing] = useState<Set<string>>(() => new Set());
  const [fading, setFading] = useState<Set<string>>(() => new Set());
  const suppressOpen = useRef(false);
  const seenSeq = useRef<number | null>(null);
  const wasActive = useRef<Set<string>>(new Set());
  const board = page?.board;

  useEffect(() => {
    const id = window.setInterval(() => useAgentPresenceStore.getState().tick(), AGENT_TICK_MS);
    useAgentPresenceStore.getState().tick();
    return () => window.clearInterval(id);
  }, []);

  // A card chosen in search opens here once its board shows (REQ-SEARCH-020).
  const searchReveal = useSearchStore((s) => s.reveal);
  useEffect(() => {
    if (!searchReveal || searchReveal.kind !== 'card' || !board || searchReveal.pageId !== page?.id) return;
    useSearchStore.getState().setReveal(null);
    const card = board.cards.find((c) => c.id === searchReveal.id && !c.archivedAt);
    if (card) setOpened(card);
  }, [searchReveal, board, page?.id]);

  useEffect(() => {
    if (!board) return;

    setOpened((previous) => {
      if (!previous) return null;
      const found = board.cards.find((card) => card.id === previous.id);
      if (!found || found.archivedAt) return null;
      return found;
    });
  }, [board]);

  useEffect(() => {
    if (!board) return;
    const latest = board.events[board.events.length - 1]?.seq ?? 0;
    if (seenSeq.current === null) {
      seenSeq.current = latest;
      return;
    }
    const fresh = board.events.filter((event) => event.seq > (seenSeq.current ?? 0));
    seenSeq.current = latest;
    const ids = fresh
      .filter((event) => event.actor !== 'you' && event.cardId)
      .map((event) => event.cardId as string);
    if (!ids.length) return;
    setFlashing((current) => new Set([...current, ...ids]));
    const timer = window.setTimeout(() => {
      setFlashing((current) => {
        const next = new Set(current);
        for (const id of ids) next.delete(id);
        return next;
      });
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [board]);

  // Agents act under the `me` name they pass on each call, which need not match
  // their MCP process label, so presence cannot be matched per name. A held card
  // stays lit while its agent has shown a sign of life within the quiet window and
  // the card is not finished or waiting; only an empty agent list (every agent gone)
  // or the agent leaving puts the light out early.
  const agentsGone = presenceSeen && connected.length === 0;
  const activeIdList = (board?.cards ?? [])
    .filter((card) => {
      // The highlight shows agents at work; the owner's own edits never light a card.
      if (!card.assignee || card.assignee === 'you') return false;
      const actor = actors[card.assignee];
      if (!actor || actor.cardId !== card.id) return false;
      if (card.archivedAt || !workableColumn(card.column)) return false;
      if (now - actor.lastActionAt > AGENT_ACTIVE_MS) return false;
      if (agentsGone) return false;
      if (left[card.assignee]) return false;
      return true;
    })
    .map((card) => card.id);
  const activeCardIds = new Set(activeIdList);
  const activeKey = activeIdList.slice().sort().join(',');
  const chips = agentChips(
    board?.cards ?? [],
    connected,
    actors,
    now,
    page?.id ?? '',
    presenceSeen,
    left,
  );
  const chipNames = chips.map((chip) => chip.name).join(',');

  // Agent cards gone quiet: in progress, an agent's name on them, no sign of life for a while.
  const quietKey = (board?.cards ?? [])
    .filter((card) => {
      if (card.archivedAt || card.column !== 'doing' || !card.assignee || card.assignee === 'you') return false;
      const actor = actors[card.assignee];
      const lastSeen = actor && actor.cardId === card.id ? actor.lastActionAt : card.updatedAt;
      return now - lastSeen > AGENT_QUIET_MS;
    })
    .map((card) => card.id)
    .sort()
    .join(',');
  const quietCardIds = useMemo(() => new Set(quietKey ? quietKey.split(',') : []), [quietKey]);

  // Tree view: the agents that hold a card on this board. Keyed by strings so each list keeps its
  // identity until something it shows changes (the notes change once a minute, the agents do not).
  const heldRows = chips.flatMap((chip) => {
    const actor = actors[chip.name];
    const card = actor?.cardId ? board?.cards.find((item) => item.id === actor.cardId) : undefined;
    if (!actor || !card || card.archivedAt || card.assignee !== chip.name) return [];
    const minutes = Math.floor((now - actor.lastActionAt) / 60_000);
    const note = chip.active ? 'working now' : quietCardIds.has(card.id) ? `quiet ${minutes} min` : 'holding';
    return [{ name: chip.name, color: chip.color, cardId: card.id, live: chip.active, note }];
  });
  const treeKey = heldRows.map((row) => `${row.name}|${row.color}|${row.cardId}|${row.live ? 1 : 0}`).join(LIST_BREAK);
  const notesKey = heldRows.map((row) => `${row.name}|${row.note}`).join(LIST_BREAK);
  const treeAgents = useMemo<TreeAgent[]>(
    () => treeKey.split(LIST_BREAK).filter(Boolean).map((entry) => {
      const [name, color, cardId, live] = entry.split('|');
      return { name, color, cardId, live: live === '1' };
    }),
    [treeKey],
  );
  const treeNotes = useMemo<Record<string, string>>(
    () => Object.fromEntries(notesKey.split(LIST_BREAK).filter(Boolean).map((entry) => {
      const cut = entry.indexOf('|');
      return [entry.slice(0, cut), entry.slice(cut + 1)];
    })),
    [notesKey],
  );

  useEffect(() => {
    if (spotlight && !(chipNames ? chipNames.split(',') : []).includes(spotlight)) {
      setSpotlight(null);
    }
  }, [spotlight, chipNames]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (opened || questionDrop) return;
      if (drag?.active) {
        // Escape mid-drag puts the card back where it came from.
        cancelledDrag.current = true;
        setLanding({ cardId: drag.cardId, left: drag.x - drag.grabX, top: drag.y - drag.grabY });
        setDrag(null);
        setDrop(null);
        return;
      }
      setSpotlight(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [opened, questionDrop, drag]);

  useEffect(() => {
    const nextActive = new Set(activeKey ? activeKey.split(',') : []);
    const lost = [...wasActive.current].filter((id) => !nextActive.has(id));
    wasActive.current = nextActive;
    if (!lost.length) return;
    setFading((current) => new Set([...current, ...lost]));
    const timer = window.setTimeout(() => {
      setFading((current) => {
        const next = new Set(current);
        for (const id of lost) next.delete(id);
        return next;
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [activeKey]);

  if (!page || !board) return null;

  const edit = (fn: (current: BoardData) => BoardData) => updateBoard(page.id, fn);
  const live = liveCards(board.cards);
  const dependencyInfo = dependencyLines(board, live);
  const archivedCards = board.cards
    .filter((card) => card.archivedAt)
    .slice()
    .sort((leftCard, rightCard) => (rightCard.archivedAt ?? 0) - (leftCard.archivedAt ?? 0));
  const labels = boardLabels(live);
  const labelFilter = (labelFilters[page.id] ?? []).filter((label) => labels.some((entry) => entry.label === label));
  const setLabelFilter = (selected: string[]) => setLabelFilters((current) => ({ ...current, [page.id]: selected }));
  const changes = lastChanges(board);
  const since = recentSince(recentWindowId, now, lastVisit);
  // The tree keeps every card it would show and fades the unchanged ones, so it skips the Recent filter.
  const treeCards = live
    .filter((card) => !needsMe || card.column === 'waiting')
    .filter((card) => !labelFilter.length || card.labels.some((label) => labelFilter.includes(label)));
  const visibleCards = recentOn ? treeCards.filter((card) => isRecent(card, changes, since)) : treeCards;
  const recentKey = recentOn ? visibleCards.map((card) => card.id).sort().join(',') : null;
  const filtered = needsMe || recentOn || labelFilter.length > 0;
  // One click back to the whole board: every filter off (REQ-BOARD-079).
  const showEverything = () => {
    setNeedsMe(false);
    chooseTime('all');
    setLabelFilter([]);
  };
  const windowInfo = recentWindow(recentWindowId);
  const windowPhrase = recentWindowId === 'visit'
    ? (lastVisit === null ? 'in the last 24 hours' : 'since your last visit')
    : `in the ${windowInfo.label.toLowerCase()}`;
  const connectedNames = connected.map((agent) => agent.label).filter((name) => name !== 'you' && !left[name]);
  const agentLaneScope = viewMode === 'lanes'
    ? scopeLanes(
      agentLanes({
        // The label filter narrows the cards a lane shows; the log still names every agent.
        cards: labelFilter.length
          ? board.cards.filter((card) => card.labels.some((label) => labelFilter.includes(label)))
          : board.cards,
        events: board.events,
        actors,
        connected: connectedNames,
        left,
        now,
        agentsGone,
      }),
      {
        // Agents quiet for longer than the Recent window (24 h while Recent is off) fold away.
        activeSince: recentOn ? since : now - LANES_ACTIVE_MS,
        connected: connectedNames,
        needsMe,
        recentOn,
        labelsOn: labelFilter.length > 0,
      },
    )
    : null;
  const lanes = boardLanes(live, visibleCards, labelFilter);
  const collapsed = collapsedLanes[page.id] ?? [];
  const collapsedNow = (key: string) => collapsed.includes(key);
  const labelColors = boardLabelColors(board.cards);
  const toggleLane = (key: string) => setCollapsedLanes((current) => {
    const list = current[page.id] ?? [];
    return { ...current, [page.id]: list.includes(key) ? list.filter((item) => item !== key) : [...list, key] };
  });
  const waitingCount = live.filter((card) => card.column === 'waiting').length;
  const spotlightActive = spotlight && chips.some((chip) => chip.name === spotlight)
    ? spotlight
    : null;

  const draggedCard = drag?.active ? board.cards.find((card) => card.id === drag.cardId) : undefined;

  const archivedBy = (card: BoardCard) => {
    const event = [...board.events]
      .reverse()
      .find((item) => item.type === 'archived' && item.cardId === card.id);
    return event?.actor;
  };

  const updateDrop = (event: React.PointerEvent<HTMLElement>, current: DragState) => {
    const columnElement = (document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null)
      ?.closest<HTMLElement>('[data-board-column]');

    if (!columnElement) return;

    const column = columnElement.dataset.boardColumn as BoardColumnId;
    // Over a lane, that lane; over the column header or its add button, the lane the card came from.
    const laneElements = [...columnElement.querySelectorAll<HTMLElement>('[data-board-lane]')];
    const laneElement = (document.elementFromPoint(event.clientX, event.clientY) as HTMLElement | null)
      ?.closest<HTMLElement>('[data-board-lane]')
      ?? laneElements.find((element) => element.dataset.boardLane === current.lane)
      ?? laneElements[laneElements.length - 1];
    if (!laneElement) return;
    const lane = laneElement.dataset.boardLane as string;
    const cardElements = [...laneElement.querySelectorAll<HTMLElement>('[data-board-card]')]
      .filter((element) => element.dataset.boardCard !== current.cardId);
    let index = cardElements.findIndex((element) => {
      const rectangle = element.getBoundingClientRect();
      return event.clientY < rectangle.top + rectangle.height / 2;
    });

    if (index < 0) index = cardElements.length;
    setDrop({ column, lane, index });
  };

  // A drop slot counts only the lane's cards on screen; translate it to a place
  // among all the column's cards so cards hidden by a filter or in other lanes keep their order.
  const fullColumnIndex = (column: BoardColumnId, lane: string, visibleIndex: number, cardId: string) => {
    const all = cardsIn(live, column).filter((card) => card.id !== cardId);
    const shown = cardsIn(visibleCards, column).filter((card) => card.id !== cardId && inLane(card, lane));
    if (shown.length === all.length) return visibleIndex;
    const before = shown[visibleIndex];
    if (before) return all.indexOf(before);
    const last = shown[shown.length - 1];
    return last ? all.indexOf(last) + 1 : all.length;
  };

  const finishDrag = () => {
    if (!drag?.active || !drop) {
      setDrag(null);
      setDrop(null);
      return;
    }

    setLanding({ cardId: drag.cardId, left: drag.x - drag.grabX, top: drag.y - drag.grabY });

    const currentCard = board.cards.find((card) => card.id === drag.cardId);
    const labels = currentCard && drop.lane !== drag.lane
      ? relabel(currentCard.labels, drag.lane, drop.lane)
      : undefined;
    const index = fullColumnIndex(drop.column, drop.lane, drop.index, drag.cardId);

    if (
      currentCard
      && drop.column === 'waiting'
      && currentCard.column !== 'waiting'
      && !currentCard.question
    ) {
      setQuestionDrop({ cardId: currentCard.id, column: drop.column, index, labels });
    } else {
      // A card that still waits on others asks before it starts (REQ-BOARD-063).
      const force = currentCard ? confirmStart(board, currentCard, drop.column) : false;
      if (force === null) {
        setLanding(null);
        setDrag(null);
        setDrop(null);
        return;
      }
      edit((current) => {
        const moved = moveCard(current, { cardId: drag.cardId, to: drop.column, index, force }, ACTOR, Date.now());
        return labels ? updateCard(moved, { cardId: drag.cardId, labels }, ACTOR, Date.now()) : moved;
      });
    }

    setDrag(null);
    setDrop(null);
  };

  const moveWithKeyboard = (
    card: BoardCard,
    event: React.KeyboardEvent<HTMLButtonElement>,
  ) => {
    if (!event.altKey) return;

    const columnIndex = BOARD_COLUMNS.findIndex((column) => column.id === card.column);
    let target: BoardColumnId | undefined;
    let index = card.order;

    if (event.key === 'ArrowLeft') target = BOARD_COLUMNS[columnIndex - 1]?.id;
    if (event.key === 'ArrowRight') target = BOARD_COLUMNS[columnIndex + 1]?.id;
    if (event.key === 'ArrowUp') {
      target = card.column;
      index = card.order - 1;
    }
    if (event.key === 'ArrowDown') {
      target = card.column;
      index = card.order + 1;
    }
    if (!target) return;

    event.preventDefault();

    if (target === 'waiting' && card.column !== 'waiting' && !card.question) {
      setQuestionDrop({ cardId: card.id, column: target, index });
      return;
    }

    const force = confirmStart(board, card, target);
    if (force === null) return;

    edit((current) => moveCard(current, {
      cardId: card.id,
      to: target,
      index,
      force,
    }, ACTOR, Date.now()));
  };

  return (
    <LabelColorsContext.Provider value={labelColors}>
    <RecentChangesContext.Provider value={recentOn ? changes : null}>
      <main
        className="board-view"
        data-testid="board-view"
        data-spotlight={spotlightActive ?? undefined}
        onPointerMove={(event) => {
          if ((event.target as HTMLElement).closest('.board-overlay')) return;
          if (!drag) return;

          const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
          const current = drag.active || distance >= 5
            ? { ...drag, active: true, x: event.clientX, y: event.clientY }
            : drag;

          if (!current.active) return;
          setDrag(current);
          updateDrop(event, current);
        }}
        onPointerUpCapture={(event) => {
          if ((event.target as HTMLElement).closest('.board-overlay')) return;
          suppressOpen.current = Boolean(drag?.active) || cancelledDrag.current;
          cancelledDrag.current = false;
          finishDrag();
        }}
        onPointerCancel={(event) => {
          if ((event.target as HTMLElement).closest('.board-overlay')) return;
          finishDrag();
        }}
      >
        <header className="board-view__header">
          <div>
            <h1>{page.title}</h1>
            <p className="board-view__count">
              <span data-testid="board-card-count">
                Board · {filtered ? `${visibleCards.length} of ${live.length}` : live.length} cards
              </span>
              {filtered && (
                <>
                  {' · '}
                  <button type="button" className="board-show-all" data-testid="board-show-all" onClick={showEverything}>
                    Show all {live.length}
                  </button>
                </>
              )}
            </p>
          </div>
          <div className="board-view__controls">
            <div className="board-view-switch" role="group" aria-label="Board view" data-testid="board-view-switch">
              {(['cards', 'tree', 'lanes'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={viewMode === mode ? 'board-view-switch__option board-view-switch__option--active' : 'board-view-switch__option'}
                  data-testid={`board-view-${mode}`}
                  aria-pressed={viewMode === mode}
                  onClick={() => {
                    setViewMode(mode);
                    writeViewMode(mode);
                  }}
                >
                  {mode === 'cards' ? 'Cards' : mode === 'tree' ? 'Tree' : 'Lanes'}
                </button>
              ))}
            </div>
            <button
              type="button"
              className={needsMe ? 'board-filter board-filter--active' : 'board-filter'}
              data-testid="board-filter-needs-me"
              aria-pressed={needsMe}
              title={needsMe ? 'Showing only cards waiting on you. Click to show every card.' : 'Show only cards waiting on you'}
              onClick={() => setNeedsMe((current) => !current)}
            >
              Needs me
              {waitingCount > 0 && (
                <span className="board-filter__badge" data-testid="board-needs-me-count">
                  {waitingCount}
                </span>
              )}
            </button>
            <BoardMenu
              label="Changed in"
              testId="board-time"
              align="end"
              triggerClassName={`board-filter board-time${recentOn ? ' board-filter--active' : ''}`}
              trigger={(
                <>
                  <Clock size={14} />
                  {recentOn ? windowInfo.short : 'All time'}
                  <ChevronDown size={14} className="board-property__chevron" />
                </>
              )}
            >
              {(close) => (
                <div role="listbox" aria-label="Changed in">
                  {([{ id: 'all', label: 'All time' }, ...RECENT_WINDOWS] as const).map((item, index) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={item.id === 'all' ? !recentOn : recentOn && item.id === recentWindowId}
                      className={`board-menu__option${index === 1 ? ' board-menu__option--rule' : ''}`}
                      data-testid={`board-time-${item.id}`}
                      onClick={() => {
                        chooseTime(item.id);
                        close();
                      }}
                    >
                      <span className="board-label-filter__box">
                        {(item.id === 'all' ? !recentOn : recentOn && item.id === recentWindowId) && <Check size={12} />}
                      </span>
                      <span className="board-menu__option-text">
                        {item.id === 'all' ? 'All time' : `Changed: ${item.label.toLowerCase()}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </BoardMenu>
            <LabelFilter labels={labels} selected={labelFilter} onChange={setLabelFilter} />
            {archivedCards.length > 0 && (
              <button
                type="button"
                className={showArchived ? 'board-filter board-filter--active' : 'board-filter'}
                data-testid="board-archived-toggle"
                aria-pressed={showArchived}
                onClick={() => setShowArchived((current) => !current)}
              >
                Archived ({archivedCards.length})
              </button>
            )}
            <button
              type="button"
              className="board-button board-button--primary"
              data-testid="board-new-card"
              onClick={() => {
                showEverything();
                document.querySelector<HTMLButtonElement>('[data-testid="board-add-card-todo"]')?.click();
              }}
            >
              <Plus size={16} />
              Card
            </button>
          </div>
        </header>
        <AgentsStrip
          chips={chips}
          spotlight={spotlightActive}
          onToggleSpotlight={(name) => setSpotlight((current) => (current === name ? null : name))}
          onDismiss={(name) => useAgentPresenceStore.getState().leave(name)}
        />
        {showArchived && archivedCards.length > 0 && (
          <div className="board-archived" data-testid="board-archived-list">
            {archivedCards.map((card) => (
              <div key={card.id} className="board-archived__row">
                <span className="board-card__number">#{card.number}</span>
                <strong className="board-archived__title">{card.title}</strong>
                <span className="board-archived__meta">
                  {relativeTime(card.archivedAt ?? 0)}
                  {archivedBy(card) ? ` · ${displayName(archivedBy(card))}` : ''}
                </span>
                <button
                  type="button"
                  className="board-button"
                  data-testid={`board-restore-${card.number}`}
                  onClick={() => edit((current) => restoreCard(current, {
                    cardId: card.id,
                  }, ACTOR, Date.now()))}
                >
                  Restore
                </button>
              </div>
            ))}
          </div>
        )}
        {recentOn && visibleCards.length === 0 && treeCards.length > 0 && (
          <div className="board-recent-empty" data-testid="board-recent-empty">
            <span>Nothing changed {windowPhrase}.</span>
            {recentWindowId !== 'week' && (
              <button
                type="button"
                className="board-button"
                data-testid="board-recent-widen"
                onClick={() => chooseTime('week')}
              >
                Show the last 7 days
              </button>
            )}
            <button type="button" className="board-button" data-testid="board-recent-all" onClick={showEverything}>
              Show all cards
            </button>
          </div>
        )}
        <div
          className={`board-view__content${
            activityCollapsed ? ' board-view__content--activity-collapsed' : ''
          }`}
        >
          {viewMode === 'lanes' ? (
            <AgentLanes
              lanes={agentLaneScope?.shown ?? []}
              inactive={agentLaneScope?.inactive ?? []}
              windowPhrase={recentOn ? windowPhrase : 'in the last 24 hours'}
              emptyText={needsMe
                ? 'No agent is waiting on you.'
                : labelFilter.length
                  ? 'No agent has worked on cards with these labels.'
                  : undefined}
              now={now}
              boardTitle={page.title}
              onOpenCard={(card) => setOpened(card)}
            />
          ) : viewMode === 'tree' ? (
            <BoardTree
              cards={treeCards}
              recentKey={recentKey}
              events={board.events}
              quietCardIds={quietCardIds}
              agents={treeAgents}
              agentNotes={treeNotes}
              spotlight={spotlightActive}
              title={page.title}
              onOpenCard={(cardId) => {
                const card = board.cards.find((item) => item.id === cardId);
                if (card) setOpened(card);
              }}
            />
          ) : (
            <div
              className="board-view__columns"
              style={{ gridTemplateRows: `auto repeat(${lanes.length}, ${labels.length > 0 ? 'auto auto' : 'auto'}) 1fr` }}
            >
              {BOARD_COLUMNS.map((column) => {
                const isDropColumn = drop?.column === column.id;

                return (
                  <BoardColumn
                    key={column.id}
                    column={column}
                    count={cardsIn(visibleCards, column.id).length}
                    lanes={lanes.map((lane) => ({
                      ...lane,
                      cards: cardsIn(lane.cards, column.id),
                      total: lane.cards.length,
                      collapsed: collapsed.includes(lane.key),
                    }))}
                    showLaneTitles={labels.length > 0}
                    draggingCardId={drag?.active ? drag.cardId : undefined}
                    dropLane={isDropColumn ? drop.lane : undefined}
                    dropIndex={isDropColumn ? drop.index : undefined}
                    dropHeight={drag?.active ? drag.height : undefined}
                    animate={Boolean(drag?.active || landing)}
                    landing={landing}
                    onLanded={() => setLanding(null)}
                    activeCardIds={activeCardIds}
                    dependencyInfo={dependencyInfo}
                    fadingCardIds={fading}
                    flashingCardIds={flashing}
                    onCreate={(title) => edit((current) => createCard(current, {
                      title,
                      column: column.id,
                    }, ACTOR, Date.now()))}
                    onOpen={(card) => {
                      if (!suppressOpen.current) setOpened(card);
                      suppressOpen.current = false;
                    }}
                    onCardPointerDown={(card, event, lane) => {
                      if ((event.target as HTMLElement).closest('input, button[data-no-drag]')) return;
                      event.currentTarget.setPointerCapture(event.pointerId);
                      const rect = event.currentTarget.getBoundingClientRect();
                      setDrag({
                        cardId: card.id,
                        startX: event.clientX,
                        startY: event.clientY,
                        x: event.clientX,
                        y: event.clientY,
                        grabX: event.clientX - rect.left,
                        grabY: event.clientY - rect.top,
                        width: rect.width,
                        height: rect.height,
                        active: false,
                        lane,
                      });
                    }}
                    onCardPointerUp={() => undefined}
                    onCardKeyDown={moveWithKeyboard}
                    spotlightName={spotlightActive}
                    onClearDone={column.id === 'done'
                      ? () => edit((current) => clearDone(current, ACTOR, Date.now()))
                      : undefined}
                  />
                );
              })}
              {labels.length > 0 && lanes.map((lane, index) => (
                <div
                  key={`lane-${lane.key}`}
                  className={`board-lane-header${index === 0 ? ' board-lane-header--first' : ''}`}
                  data-testid="board-lane-title"
                  style={{ gridRow: 2 + index * 2, borderLeftColor: lane.label ? labelColor(lane.label, labelColors).color : undefined }}
                >
                  <button
                    type="button"
                    className="board-lane-header__toggle"
                    aria-label={`${collapsedNow(lane.key) ? 'Expand' : 'Collapse'} ${lane.label ?? 'No label'} lane`}
                    aria-expanded={!collapsedNow(lane.key)}
                    onClick={() => toggleLane(lane.key)}
                  >
                    {collapsedNow(lane.key) ? <ChevronRight size={16} /> : <ChevronDown size={16} />}
                  </button>
                  {lane.label ? <span className="board-label" style={labelColor(lane.label, labelColors)}>{lane.label}</span> : <span className="board-lane-header__none">No label</span>}
                  <span className="board-lane-header__count">
                    {lane.cards.length} card{lane.cards.length === 1 ? '' : 's'}
                  </span>
                </div>
              ))}
            </div>
          )}
          <ActivityPanel
            board={board}
            collapsed={activityCollapsed}
            onToggle={() => {
              const next = !activityCollapsed;
              setActivityCollapsed(next);
              writeActivityCollapsed(next);
            }}
          />
        </div>
        {drag?.active && draggedCard && (
          <div
            className="board-drag-ghost"
            data-testid="board-drag-ghost"
            style={{ left: drag.x - drag.grabX, top: drag.y - drag.grabY, width: drag.width }}
          >
            <BoardCardFace
              card={draggedCard}
              dragging={false}
              ghost
              onOpen={() => undefined}
              onPointerDown={() => undefined}
              onKeyDown={() => undefined}
            />
          </div>
        )}
        {questionDrop && (
          <QuestionPrompt
            onCancel={() => setQuestionDrop(null)}
            onSubmit={(question) => {
              edit((current) => {
                const moved = moveCard(current, {
                  cardId: questionDrop.cardId,
                  to: questionDrop.column,
                  index: questionDrop.index,
                  question,
                }, ACTOR, Date.now());
                return questionDrop.labels
                  ? updateCard(moved, { cardId: questionDrop.cardId, labels: questionDrop.labels }, ACTOR, Date.now())
                  : moved;
              });
              setQuestionDrop(null);
            }}
          />
        )}
        {opened && (
          <CardOverlay
            key={opened.id}
            card={opened}
            cards={board.cards}
            board={board}
            onOpenCard={(id) => {
              const target = board.cards.find((item) => item.id === id && !item.archivedAt);
              if (target) setOpened(target);
            }}
            events={board.events}
            edit={edit}
            onClose={() => setOpened(null)}
          />
        )}
      </main>
    </RecentChangesContext.Provider>
    </LabelColorsContext.Provider>
  );
}
