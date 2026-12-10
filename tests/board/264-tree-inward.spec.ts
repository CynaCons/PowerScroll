/**
 * Test 264: agents at the centre.
 * Covers: REQ-BOARD-080, REQ-BOARD-081
 *
 * Owner request 2026-12-04: "a mode for the tree where new agents are pushing toward the
 * center and not outwards" (v0.99.7: live work first on each branch, older finished work
 * faded). Owner report 2026-12-05: the agents themselves should operate at the centre,
 * "like sperms around an ovule/egg"; owner pick: a ring of agents around the hub.
 * Owner report 2026-12-05: "Can we get the labels much closer to the center?".
 * Owner spec 2026-12-05, confirmed 2026-12-06 (v0.99.11): no ring. A hub, the topic labels right
 * next to it, the working agents right at their label (first on the branch), all previous tasks
 * pushed outward. Owner report 2026-12-06: on a real board "all agents are stuck on one circle very
 * far from center": the third test holds a large, uneven board to the same rules.
 * Driven through the Show menu and `window.__POWERNOTE_BOARD_TREE__`.
 */
import { expect, test, type Page } from '@playwright/test';
import { stubBridgeUrl, waitForBridgeReady, waitForCanvasReady } from '../helpers';

async function openBoard(page: Page) {
  await stubBridgeUrl(page);
  await page.goto('/');
  await waitForCanvasReady(page);
  await waitForBridgeReady(page);
  await page.getByTestId('nav-hierarchy').click();
  await page.getByTestId('add-board-btn').click();
  await expect(page.getByTestId('board-view')).toBeVisible();
  await page.getByTestId('nav-hierarchy').click();
  return page.evaluate(() => (window as any).__POWERNOTE_STORES__.workspace.getState().activePageId as string);
}

/** One topic: six finished cards (d1 oldest .. d6 newest), one in progress, one waiting, two queued. */
async function seed(page: Page, boardId: string) {
  await page.evaluate((id) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    const now = Date.now();
    const specs: Array<[string, string, number, string | undefined]> = [
      ['d1', 'done', now - 6 * 3_600_000, undefined],
      ['d2', 'done', now - 5 * 3_600_000, undefined],
      ['d3', 'done', now - 4 * 3_600_000, undefined],
      ['d4', 'done', now - 3 * 3_600_000, undefined],
      ['d5', 'done', now - 2 * 3_600_000, undefined],
      ['d6', 'done', now - 1 * 3_600_000, undefined],
      ['work', 'doing', now - 60_000, 'feature-1'],
      ['ask', 'waiting', now - 60_000, 'feature-2'],
      ['q1', 'todo', now - 9_000_000, undefined],
      ['q2', 'todo', now - 9_000_000, undefined],
    ];
    const per: Record<string, number> = {};
    const cards = specs.map(([title, column, at, assignee], index) => {
      const order = per[column] ?? 0;
      per[column] = order + 1;
      return {
        id: title, number: index + 1, title, description: '', column, order, assignee, labels: ['work'],
        checklist: [], notes: [], question: column === 'waiting' ? 'Which way?' : undefined,
        createdBy: 'planner', createdAt: now - 10_000_000 + index, updatedAt: at,
      };
    });
    store.updateBoard(id, () => ({ cards, events: [], nextNumber: cards.length + 1, nextSeq: 1 }));
  }, boardId);
}

interface Node { kind: string; cardId?: string; x: number; y: number; r: number; aged: boolean; nowR: number | null }
const cardsByRadius = async (page: Page) => {
  const nodes = (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes())) as Node[];
  return nodes
    .filter((node) => node.kind === 'card')
    .map((node) => ({ ...node, d: Math.round(Math.hypot(node.x, node.y) * 100) / 100 }))
    .sort((left, right) => left.d - right.d);
};
const ringOf = (list: Array<{ cardId?: string; d: number }>, id: string) => list.find((node) => node.cardId === id)!.d;

test('agents at the centre: topics next to the hub, live cards first after them, history newest to oldest outward, older finished cards faded', async ({ page }) => {
  const boardId = await openBoard(page);
  await seed(page, boardId);
  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  await expect.poll(async () => (await cardsByRadius(page)).length).toBe(10);

  // Outward (default): the oldest finished card is next to the topic, queued cards at the tips, nothing faded.
  let list = await cardsByRadius(page);
  expect(list[0].cardId).toBe('d1');
  expect(ringOf(list, 'q1')).toBeGreaterThan(ringOf(list, 'work'));
  expect(list.some((node) => node.aged)).toBe(false);

  await page.getByTestId('board-tree-show').click();
  await expect(page.getByTestId('board-tree-show-inward')).not.toBeChecked();
  await page.getByTestId('board-tree-show-inward').check();
  // The "now" mark only reads on the outward tree.
  await expect(page.getByTestId('board-tree-show-now')).toBeDisabled();
  await expect.poll(async () => (await cardsByRadius(page))[0].cardId).not.toBe('d1');

  list = await cardsByRadius(page);
  const all = (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes())) as Array<Node & { key: string; parent: number }>;
  const topicIndex = all.findIndex((node) => node.kind === 'topic');
  const topic = all[topicIndex];
  // The topic and its name sit right next to the hub (outward the topics sit at 218).
  const topicD = Math.hypot(topic.x, topic.y);
  expect(topicD).toBeLessThan(140);
  // The cards in progress and waiting come first, on the first ring right after their topic.
  expect(list.slice(0, 2).map((node) => node.cardId).sort()).toEqual(['ask', 'work']);
  expect(ringOf(list, 'ask')).toBeCloseTo(ringOf(list, 'work'), 0);
  const live = Math.max(ringOf(list, 'ask'), ringOf(list, 'work'));
  expect(live - topicD).toBeLessThan(50);
  for (const id of ['ask', 'work']) expect(all.find((node) => node.cardId === id)!.parent).toBe(topicIndex);
  const [one, two] = ['ask', 'work'].map((id) => all.find((node) => node.cardId === id)!);
  expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeGreaterThan(one.r + two.r);
  // Then finished cards newest to oldest, then the queue at the rim (a ring may hold both).
  for (const id of ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'q1', 'q2']) expect(ringOf(list, id)).toBeGreaterThan(live);
  const done = ['d6', 'd5', 'd4', 'd3', 'd2', 'd1'].map((id) => ringOf(list, id));
  for (let i = 1; i < done.length; i++) expect(done[i]).toBeGreaterThanOrEqual(done[i - 1]);
  for (const id of ['q1', 'q2']) expect(ringOf(list, id)).toBeGreaterThanOrEqual(ringOf(list, 'd1'));

  // The three newest finished cards keep full ink and size; older ones fade and shrink outward.
  const byId = new Map(list.map((node) => [node.cardId, node]));
  for (const id of ['d6', 'd5', 'd4']) expect(byId.get(id)).toMatchObject({ aged: false, r: 6 });
  for (const id of ['d3', 'd2', 'd1']) expect(byId.get(id)!.aged).toBe(true);
  expect(byId.get('d3')!.r).toBeLessThan(6);
  expect(byId.get('d1')!.r).toBeLessThan(byId.get('d3')!.r);
  for (const id of ['work', 'ask', 'q1', 'q2']) expect(byId.get(id)!.aged).toBe(false);
  // No "now" marks on the inward tree.
  const topics = (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes())) as Node[];
  expect(topics.filter((node) => node.kind === 'topic').every((node) => node.nowR === null)).toBe(true);

  // Kept in this browser, and switching back restores the outward tree.
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('powerscroll-tree-show') ?? '{}'));
  expect(saved).toMatchObject({ inward: true });
  await page.keyboard.press('Escape');
  await page.getByTestId('board-view-cards').click();
  await expect(page.getByTestId('board-tree')).toHaveCount(0);
  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  await expect.poll(async () => (await cardsByRadius(page))[0]?.cardId).not.toBe('d1');
  await page.getByTestId('board-tree-show').click();
  await expect(page.getByTestId('board-tree-show-inward')).toBeChecked();
  await page.getByTestId('board-tree-show-inward').uncheck();
  await expect(page.getByTestId('board-tree-show-now')).toBeEnabled();
  await expect.poll(async () => (await cardsByRadius(page))[0].cardId).toBe('d1');
  const back = (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes()) as Node[]).find((node) => node.kind === 'topic')!;
  expect(Math.round(Math.hypot(back.x, back.y))).toBe(218);
  expect((await cardsByRadius(page)).some((node) => node.aged)).toBe(false);
});

test('agents at the centre: an agent holding a queued or finished card comes first too', async ({ page }) => {
  // Owner report 2026-12-05: "the agents are still on the outer circles ... Agents should be in inner circles".
  const boardId = await openBoard(page);
  await seed(page, boardId);
  await page.evaluate((id) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    store.updateBoard(id, (board: any) => ({
      ...board,
      cards: board.cards.map((card: any) => (card.id === 'q1' ? { ...card, assignee: 'feature-3' } : card.id === 'd6' ? { ...card, assignee: 'feature-4' } : card)),
    }));
    const presence = (window as any).__POWERNOTE_AGENT_PRESENCE__.getState();
    presence.recordAction('feature-3', { cardId: 'q1', boardId: id });
    presence.recordAction('feature-4', { cardId: 'd6', boardId: id });
  }, boardId);
  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  await page.getByTestId('board-tree-show').click();
  await page.getByTestId('board-tree-show-inward').check();
  await page.keyboard.press('Escape');

  await expect.poll(async () => (await cardsByRadius(page)).slice(0, 4).map((node) => node.cardId).sort())
    .toEqual(['ask', 'd6', 'q1', 'work']);
  const list = await cardsByRadius(page);
  // All four sit right after the topic, before any other card on the branch.
  const first = list.slice(0, 4).map((node) => node.d);
  expect(Math.max(...first)).toBeLessThan(list[4].d);
  // The other finished cards keep their order and fade: d5 is now the newest one on the branch.
  const byId = new Map(list.map((node) => [node.cardId, node]));
  for (const id of ['d5', 'd4', 'd3']) expect(byId.get(id)!.aged).toBe(false);
  expect(byId.get('d2')!.aged).toBe(true);
});

/** A large, uneven board: 24 topics, two of them with 6 and 8 agents at work, long history, stale cards. */
async function seedBig(page: Page, boardId: string) {
  return page.evaluate((id) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    let seedValue = 7;
    const rnd = () => (seedValue = (seedValue * 16807) % 2147483647) / 2147483647;
    const names = ['Editor', 'Board', 'Sync', 'Release', 'Tree view', 'Lanes', 'MCP bridge', 'Search', 'Canvas', 'Diagrams',
      'Text blocks', 'Images', 'Files', 'Autosave', 'Plan page', 'Site', 'Toolbar', 'Shapes', 'Drawing', 'Hierarchy',
      'Export', 'Settings', 'Perf', 'Docs'];
    const cards: any[] = [];
    const present: Array<[string, string]> = [];
    const per: Record<string, number> = {};
    const now = Date.now();
    const add = (label: string, column: string, at: number, assignee?: string) => {
      const n = cards.length + 1;
      const order = per[column] = (per[column] ?? -1) + 1;
      cards.push({
        id: `c${n}`, number: n, title: `${label} task ${n}`, description: '', column, order, assignee, labels: [label],
        checklist: [], notes: [], question: column === 'waiting' ? 'Which way?' : undefined, createdBy: 'planner',
        createdAt: now - 3e9 + n, updatedAt: at,
      });
      return `c${n}`;
    };
    names.forEach((label, k) => {
      const done = Math.floor(5 + rnd() * (k < 4 ? 70 : 25));
      const doing = k === 0 ? 8 : k === 1 ? 6 : k < 10 ? Math.floor(rnd() * 3) : rnd() < 0.3 ? 1 : 0;
      const waiting = rnd() < 0.25 ? 1 : 0;
      const todo = 1 + Math.floor(rnd() * 5);
      for (let i = 0; i < done; i++) add(label, 'done', now - (done - i) * 3.6e6 * (1 + rnd() * 5));
      for (let i = 0; i < doing; i++) {
        const name = `agent-${k}-${i}`;
        const card = add(label, 'doing', now - 6e4, name);
        if (rnd() < 0.7) present.push([name, card]);
      }
      for (let i = 0; i < waiting; i++) present.push([`asker-${k}`, add(label, 'waiting', now - 6e5, `asker-${k}`)]);
      for (let i = 0; i < todo; i++) {
        const picker = i === 0 && k % 7 === 3 ? `picker-${k}` : undefined;
        const card = add(label, 'todo', now - 1e6, picker);
        if (picker) present.push([picker, card]);
      }
    });
    store.updateBoard(id, () => ({ cards, events: [], nextNumber: cards.length + 1, nextSeq: 1 }));
    const presence = (window as any).__POWERNOTE_AGENT_PRESENCE__.getState();
    for (const [name, cardId] of present) presence.recordAction(name, { cardId, boardId: id });
    return cards.length;
  }, boardId);
}

test('agents at the centre: a large uneven board keeps every agent next to its topic, near the hub', async ({ page }) => {
  // Owner report 2026-12-06: "all agents are stuck on one circle very far from center".
  test.setTimeout(60_000);
  const boardId = await openBoard(page);
  const total = await seedBig(page, boardId);
  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  await page.getByTestId('board-tree-show').click();
  await page.getByTestId('board-tree-show-inward').check();
  await page.keyboard.press('Escape');
  type Full = Node & { key: string; parent: number; topic: string | null; state?: string; agent: string | null };
  const read = async () => (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes())) as Full[];
  await expect.poll(async () => (await read()).filter((node) => node.kind === 'card').length).toBe(total);
  await expect.poll(async () => {
    const nodes = await read();
    const topic = nodes.find((node) => node.kind === 'topic')!;
    return Math.round(Math.hypot(topic.x, topic.y));
  }).toBeLessThan(200);

  const nodes = await read();
  const dist = (node: Full) => Math.hypot(node.x, node.y);
  const topics = nodes.filter((node) => node.kind === 'topic');
  expect(topics.length).toBe(24);
  // Topics on one circle close to the hub, never touching each other.
  const topicD = dist(topics[0]);
  expect(topicD).toBeLessThanOrEqual(170.5);
  for (const topic of topics) expect(dist(topic)).toBeCloseTo(topicD, 1);
  for (let i = 0; i < topics.length; i++) {
    const next = topics[(i + 1) % topics.length];
    expect(Math.hypot(topics[i].x - next.x, topics[i].y - next.y)).toBeGreaterThan(20);
  }

  const cards = nodes.filter((node) => node.kind === 'card');
  const isLive = (node: Full) => node.state === 'doing' || node.state === 'waiting' || Boolean(node.agent);
  const liveCards = cards.filter(isLive);
  expect(liveCards.length).toBeGreaterThan(30);
  for (const topic of topics) {
    const own = cards.filter((node) => node.topic === topic.topic);
    const mine = own.filter(isLive);
    const rest = own.filter((node) => !isLive(node));
    if (!mine.length) continue;
    // Live work comes first on its branch: nearer the hub than every other card of its topic.
    if (rest.length) expect(Math.max(...mine.map(dist))).toBeLessThan(Math.min(...rest.map(dist)));
    // And stays close to its label: at most three rings after the topic, even with 8 agents on one topic.
    expect(Math.max(...mine.map(dist)) - topicD).toBeLessThan(40 + 3 * 38 + 1);
  }
  // No two cards overlap.
  const overlaps: string[] = [];
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      const gap = Math.hypot(cards[i].x - cards[j].x, cards[i].y - cards[j].y);
      if (gap <= cards[i].r + cards[j].r) overlaps.push(`${cards[i].cardId}/${cards[j].cardId}`);
    }
  }
  expect(overlaps).toEqual([]);
});

/**
 * A dense board where agents have a lot on their plate: each busy topic has many cards in progress
 * (some stale, held by no connected agent), a long queue of planned cards, long history, and the
 * card an agent is on waits on planned cards. Agents also hold queued cards in other topics.
 */
async function seedDense(page: Page, boardId: string) {
  return page.evaluate((id) => {
    const store = (window as any).__POWERNOTE_STORES__.workspace.getState();
    let seedValue = 11;
    const rnd = () => (seedValue = (seedValue * 16807) % 2147483647) / 2147483647;
    const labels = ['Editor', 'Board', 'Sync', 'Release', 'Tree view', 'Lanes', 'MCP bridge', 'Search', 'Canvas', 'Diagrams', 'Docs', 'Perf'];
    const cards: any[] = [];
    const present: Array<[string, string]> = [];
    const per: Record<string, number> = {};
    const now = Date.now();
    const add = (label: string, column: string, at: number, assignee?: string, dependsOn?: string[]) => {
      const n = cards.length + 1;
      const order = per[column] = (per[column] ?? -1) + 1;
      cards.push({
        id: `c${n}`, number: n, title: `${label} task ${n}`, description: '', column, order, assignee, labels: [label],
        checklist: [], notes: [], question: column === 'waiting' ? 'Which way?' : undefined, createdBy: 'planner',
        createdAt: now - 3e9 + n, updatedAt: at, dependsOn,
      });
      return `c${n}`;
    };
    labels.forEach((label, k) => {
      const busy = k < 6;
      for (let i = 0, done = 10 + Math.floor(rnd() * 50); i < done; i++) add(label, 'done', now - (done - i) * 3.6e6);
      // Planned work first, so the agent's card can wait on it.
      const planned: string[] = [];
      for (let i = 0, todo = busy ? 20 + Math.floor(rnd() * 15) : 3; i < todo; i++) {
        planned.push(add(label, 'todo', now - 1e6, busy && i < 6 ? `agent-${k}` : undefined, i > 0 ? [planned[i - 1]] : undefined));
      }
      // Stale cards in progress (the agent that took them is gone), queued before the live one.
      for (let i = 0, stale = busy ? 8 + Math.floor(rnd() * 6) : 1; i < stale; i++) add(label, 'doing', now - 3e6, `old-${k}-${i}`, [planned[i % planned.length]]);
      if (rnd() < 0.4) add(label, 'waiting', now - 6e5, `asker-${k}`);
      if (busy) {
        // The card the agent is on waits on planned cards; two agents per busy topic.
        present.push([`agent-${k}`, add(label, 'doing', now - 6e4, `agent-${k}`, [planned[3], planned[7]])]);
        present.push([`helper-${k}`, add(label, 'doing', now - 6e4, `helper-${k}`, [planned[2]])]);
      } else if (k % 2) {
        // An agent picking up a planned card deep in the queue.
        const card = cards.find((c) => c.id === planned[planned.length - 1]);
        card.assignee = `picker-${k}`;
        present.push([`picker-${k}`, card.id]);
      }
    });
    store.updateBoard(id, () => ({ cards, events: [], nextNumber: cards.length + 1, nextSeq: 1 }));
    const presence = (window as any).__POWERNOTE_AGENT_PRESENCE__.getState();
    for (const [name, cardId] of present) presence.recordAction(name, { cardId, boardId: id });
    return { total: cards.length, held: present.map(([, cardId]) => cardId) };
  }, boardId);
}

test('agents at the centre: on a dense board every agent is on the first ring after its topic', async ({ page }) => {
  // Owner report 2026-12-09: "when I have a lot of tasks and a lot of next planned tasks, the agent is
  // still away ... it doesn't go immediately in the inner circle, and that's what we want."
  test.setTimeout(60_000);
  const boardId = await openBoard(page);
  const { total, held } = await seedDense(page, boardId);
  await page.getByTestId('board-view-tree').click();
  await expect(page.getByTestId('board-tree')).toBeVisible();
  await page.getByTestId('board-tree-show').click();
  await page.getByTestId('board-tree-show-inward').check();
  await page.keyboard.press('Escape');
  type Full = Node & { key: string; parent: number; topic: string | null; state?: string; agent: string | null };
  const read = async () => (await page.evaluate(() => (window as any).__POWERNOTE_BOARD_TREE__.nodes())) as Full[];
  await expect.poll(async () => (await read()).filter((node) => node.kind === 'card').length).toBe(total);
  await expect.poll(async () => (await read()).filter((node) => node.agent).length).toBe(held.length);

  const nodes = await read();
  const dist = (node: Full) => Math.hypot(node.x, node.y);
  const topicD = dist(nodes.find((node) => node.kind === 'topic')!);
  const cards = nodes.filter((node) => node.kind === 'card');
  const agents = cards.filter((node) => node.agent);
  expect(agents.map((node) => node.cardId).sort()).toEqual([...held].sort());
  for (const agent of agents) {
    // On the first ring right after its topic, and its line comes from the topic.
    expect(dist(agent) - topicD, `${agent.agent}`).toBeCloseTo(40, 0);
    expect(nodes[agent.parent].kind, `${agent.agent}`).toBe('topic');
    expect(nodes[agent.parent].topic).toBe(agent.topic);
    // Nearer the hub than every card of its topic that no agent holds.
    const others = cards.filter((node) => node.topic === agent.topic && !node.agent);
    expect(dist(agent), `${agent.agent}`).toBeLessThan(Math.min(...others.map(dist)));
  }
  // No two cards overlap.
  const overlaps: string[] = [];
  for (let i = 0; i < cards.length; i++) {
    for (let j = i + 1; j < cards.length; j++) {
      if (Math.hypot(cards[i].x - cards[j].x, cards[i].y - cards[j].y) <= cards[i].r + cards[j].r) overlaps.push(`${cards[i].cardId}/${cards[j].cardId}`);
    }
  }
  expect(overlaps).toEqual([]);
});
