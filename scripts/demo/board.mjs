/**
 * The demo notebook's agent board: a small team (you and three coding agents)
 * building "Pulse", a status page app. Cards carry a history so the activity
 * panel, the tree and the lanes all have something true to show.
 *
 * Times are minutes before DEMO_BASE. The Pages build shifts every board time
 * forward at load (scripts/build-pages-demo.mjs) so the board always reads as
 * "a few minutes ago" rather than as the day the file was generated.
 */
export const DEMO_BASE = Date.UTC(2026, 11, 5, 9, 0, 0);

const at = (minutesAgo) => DEMO_BASE - Math.round(minutesAgo * 60_000);

const item = (text, done = false, depth = 0) => ({ text, done, depth });

// history: [minutesAgo, actor, type, extra?]. "created" must come first.
const CARDS = [
  {
    key: 'scaffold', title: 'Scaffold the monorepo', column: 'done', assignee: 'claude', labels: ['infra'],
    description: 'pnpm workspace with `apps/web`, `apps/worker` and `packages/db`. CI runs lint, typecheck and tests on every push.',
    checklist: [item('Workspace and shared tsconfig', true), item('GitHub Actions: lint, typecheck, test', true), item('Dev containers for Postgres and Redis', true)],
    notes: [[2860, 'claude', 'CI is green on main. `pnpm dev` starts web, worker and both containers.']],
    history: [[2900, 'you', 'created'], [2890, 'claude', 'claimed'], [2889, 'claude', 'moved', { from: 'todo', to: 'doing' }], [2862, 'claude', 'checked'], [2860, 'claude', 'noted'], [2858, 'claude', 'moved', { from: 'doing', to: 'done' }]],
  },
  {
    key: 'model', title: 'Incident data model', column: 'done', assignee: 'claude', labels: ['api'],
    description: 'An incident has a status (investigating, identified, monitoring, resolved), affected components and a list of timestamped updates.',
    checklist: [item('Schema and migration', true), item('Status transitions with guard rails', true), item('Seed data for local dev', true)],
    notes: [],
    history: [[2850, 'you', 'created'], [2840, 'claude', 'claimed'], [2839, 'claude', 'moved', { from: 'todo', to: 'doing' }], [2700, 'claude', 'checked'], [2690, 'claude', 'moved', { from: 'doing', to: 'done' }]],
  },
  {
    key: 'probes', title: 'Uptime check worker', column: 'done', assignee: 'gemini', labels: ['api'],
    description: 'HTTP probes every 30 s from three regions. Two failures in a row open an incident; three passes close it.',
    checklist: [item('Probe scheduler', true), item('Retry and timeout policy', true), item('Open and close incidents automatically', true), item('Unit tests for flapping checks', true)],
    notes: [[1500, 'gemini', 'Flapping guard added: a check has to fail twice in a row before it counts.']],
    history: [[2845, 'you', 'created'], [2700, 'gemini', 'claimed'], [2699, 'gemini', 'moved', { from: 'todo', to: 'doing' }], [1600, 'gemini', 'checked'], [1500, 'gemini', 'noted'], [1490, 'gemini', 'moved', { from: 'doing', to: 'done' }]],
  },
  {
    key: 'layout', title: 'Status page layout', column: 'done', assignee: 'aider', labels: ['web'],
    description: 'Header with overall status, one row per component with a 90-day uptime bar, incident history below.',
    checklist: [item('Overall status banner', true), item('Component rows with 90-day bars', true), item('Responsive down to 360 px', true)],
    notes: [],
    history: [[2600, 'you', 'created'], [2400, 'aider', 'claimed'], [2399, 'aider', 'moved', { from: 'todo', to: 'doing' }], [1300, 'aider', 'checked'], [1290, 'aider', 'moved', { from: 'doing', to: 'done' }]],
  },
  {
    key: 'timeline', title: 'Incident timeline on the public page', column: 'doing', assignee: 'aider', labels: ['web'],
    description: 'Each incident shows its updates newest first, with the status at each step. Uses the incident model.',
    depends: ['model', 'layout'],
    checklist: [
      item('Timeline component', true),
      item('Status chips', true),
      item('Relative times ("12 min ago")', false),
      item('Collapse resolved incidents', false),
      item('Older than 7 days folded', false, 1),
      item('"Show all" link', false, 1),
    ],
    notes: [[95, 'aider', 'Timeline renders from seed data. Working on relative times next.']],
    history: [[1280, 'you', 'created'], [300, 'aider', 'claimed'], [299, 'aider', 'moved', { from: 'todo', to: 'doing' }], [140, 'aider', 'checked'], [95, 'aider', 'noted'], [4, 'aider', 'checked']],
  },
  {
    key: 'notify', title: 'Slack and email notifications', column: 'doing', assignee: 'gemini', labels: ['api'],
    description: 'Subscribers get a message when an incident opens, changes status or resolves.',
    depends: ['probes'],
    checklist: [
      item('Notifier interface', true),
      item('Slack webhook adapter', true),
      item('Email adapter (SMTP)', false),
      item('Digest for subscribers who mute updates', false),
      item('Rate limit: one message per incident per 5 min', false),
    ],
    notes: [[60, 'gemini', 'Slack messages go out on open and resolve. Email next.']],
    history: [[1480, 'you', 'created'], [400, 'gemini', 'claimed'], [399, 'gemini', 'moved', { from: 'todo', to: 'doing' }], [200, 'gemini', 'checked'], [60, 'gemini', 'noted'], [2, 'gemini', 'updated']],
  },
  {
    key: 'chart', title: 'Response-time chart per region', column: 'doing', assignee: 'claude', labels: ['web'],
    description: 'p50 and p95 for the last 24 h, one line per region, on the component detail page.',
    depends: ['probes'],
    checklist: [item('Aggregate query (5-min buckets)', true), item('Chart component', false), item('Empty and loading states', false), item('Region legend', false)],
    notes: [],
    history: [[1400, 'you', 'created'], [120, 'claude', 'claimed'], [119, 'claude', 'moved', { from: 'todo', to: 'doing' }], [7, 'claude', 'checked']],
  },
  {
    key: 'domain', title: 'Custom domain with TLS', column: 'waiting', assignee: 'claude', labels: ['infra'],
    description: 'Let a team serve its status page from `status.theirdomain.com`, with certificates issued and renewed automatically.',
    question: 'Which DNS provider should I support first: Cloudflare or Route 53?',
    checklist: [item('CNAME verification flow', true), item('ACME certificate issuance', false), item('Provider API for automatic records', false)],
    notes: [[30, 'claude', 'Verification works by CNAME. Automatic records need a provider API, so I need a pick before going on.']],
    history: [[1200, 'you', 'created'], [240, 'claude', 'claimed'], [239, 'claude', 'moved', { from: 'todo', to: 'doing' }], [150, 'claude', 'checked'], [30, 'claude', 'noted'], [29, 'claude', 'moved', { from: 'doing', to: 'waiting' }]],
  },
  {
    key: 'pricing', title: 'Pricing page copy', column: 'waiting', assignee: 'you', labels: ['docs'],
    description: 'Free for one page and five checks. Team plan for more. Draft is in the Standups page.',
    checklist: [item('Draft', true), item('Review with a friendly customer', false)],
    notes: [],
    history: [[900, 'you', 'created'], [890, 'you', 'moved', { from: 'todo', to: 'doing' }], [600, 'you', 'checked'], [598, 'you', 'moved', { from: 'doing', to: 'waiting' }]],
  },
  {
    key: 'api', title: 'Public read-only API for incidents', column: 'todo', labels: ['api'],
    description: '`GET /v1/incidents` and `GET /v1/components`, cached for 30 s, so teams can embed their status elsewhere.',
    depends: ['model'],
    checklist: [item('Endpoints and pagination'), item('OpenAPI document'), item('Cache headers')],
    notes: [],
    history: [[1100, 'you', 'created']],
  },
  {
    key: 'maintenance', title: 'Scheduled maintenance windows', column: 'todo', labels: ['api'],
    description: 'Announce planned downtime ahead of time; checks inside the window do not open incidents.',
    depends: ['api'],
    checklist: [],
    notes: [],
    history: [[1000, 'you', 'created']],
  },
  {
    key: 'loadtest', title: 'Load test the check worker', column: 'todo', labels: ['infra'],
    description: 'Ten thousand checks at a 30 s interval on one worker. Find where it falls over.',
    depends: ['probes'],
    checklist: [item('k6 script'), item('Run against staging'), item('Write up the numbers')],
    notes: [],
    history: [[700, 'gemini', 'created']],
  },
  {
    key: 'dark', title: 'Dark theme for the status page', column: 'todo', labels: ['web'],
    description: 'Follow the visitor\'s system setting. Keep the status colours readable on both.',
    checklist: [],
    notes: [],
    history: [[650, 'you', 'created']],
  },
  {
    key: 'guide', title: 'Self-hosting guide', column: 'todo', labels: ['docs'],
    description: 'Docker Compose file, environment variables, and how to point the worker at your own SMTP server.',
    depends: ['notify'],
    checklist: [],
    notes: [],
    history: [[500, 'you', 'created']],
  },
];

export function buildBoard() {
  const ids = new Map(CARDS.map((card, i) => [card.key, `pulse-${String(i + 1).padStart(2, '0')}`]));
  const events = [];
  const cards = CARDS.map((card, i) => {
    const id = ids.get(card.key);
    const created = card.history[0];
    const checklist = card.checklist.map((entry, j) => ({ id: `${id}-i${j + 1}`, text: entry.text, done: entry.done, ...(entry.depth ? { depth: entry.depth } : {}) }));
    const notes = card.notes.map(([ago, author, text], j) => ({ id: `${id}-n${j + 1}`, author, at: at(ago), text }));
    for (const [ago, actor, type, extra] of card.history) {
      events.push({ at: at(ago), actor, type, cardId: id, ...(extra ?? {}) });
    }
    const last = Math.min(...card.history.map((h) => h[0]));
    return {
      id,
      number: i + 1,
      title: card.title,
      description: card.description,
      column: card.column,
      order: 0,
      ...(card.assignee ? { assignee: card.assignee } : {}),
      labels: card.labels,
      checklist,
      notes,
      ...(card.question ? { question: card.question } : {}),
      createdBy: created[1],
      createdAt: at(created[0]),
      updatedAt: at(last),
      ...(card.depends ? { dependsOn: card.depends.map((key) => ids.get(key)) } : {}),
    };
  });
  // Order inside each column: most recently touched first.
  for (const column of ['todo', 'doing', 'waiting', 'done']) {
    cards
      .filter((card) => card.column === column)
      .sort((a, b) => (column === 'todo' ? a.number - b.number : b.updatedAt - a.updatedAt))
      .forEach((card, order) => { card.order = order; });
  }
  events.sort((a, b) => a.at - b.at);
  events.forEach((event, i) => { event.seq = i + 1; });
  return {
    cards,
    events: events.map(({ seq, ...rest }) => ({ seq, ...rest })),
    nextNumber: cards.length + 1,
    nextSeq: events.length + 1,
  };
}
