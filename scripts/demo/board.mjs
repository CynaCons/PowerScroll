/**
 * The demo notebook's agent board: you and a team of coding agents building
 * "Pulse", a status page app, over about two days. It is written to show what
 * the board does on a busy day: one agent waiting on you, five at work, one
 * gone quiet on a card, one finished long enough ago to fold into a strip, one
 * that has just finished, and two that have not been seen for a day. Every
 * ticked item carries its text, so each agent's lane shows a trail of the
 * tasks and sub-tasks it completed, newest first.
 *
 * Times are minutes before DEMO_BASE. The Pages build shifts every board time
 * forward at load (scripts/build-pages-demo.mjs) so the board always reads as
 * "a few minutes ago" rather than as the day the file was generated.
 */
export const DEMO_BASE = Date.UTC(2026, 11, 5, 9, 0, 0);

const at = (minutesAgo) => DEMO_BASE - Math.round(minutesAgo * 60_000);

/**
 * A checklist item: [text, doneAgo?, depth?]. doneAgo is when the assignee
 * ticked it (minutes before DEMO_BASE); leave it out for an open item.
 */
const t = (text, doneAgo = null, depth = 0) => ({ text, doneAgo, depth });

/*
 * A card spec. The history is written from it:
 *   created: [ago, actor]   who filed the card and when
 *   claimed: ago            the assignee claims it and moves it to Doing
 *   items                   ticks become 'checked' events with the item's text
 *   notes: [[ago, author, text]]
 *   done / waiting: ago     the assignee moves it to Done or to Waiting
 *   extra: [[ago, actor, type, extra?]]  anything else, such as an edit
 */
const CARDS = [
  // ── claude: the foundations, then sign-in and teams; now waits on you ──
  {
    key: 'scaffold', title: 'Scaffold the monorepo', column: 'done', assignee: 'claude', labels: ['infra'],
    description: 'pnpm workspace with `apps/web`, `apps/worker` and `packages/db`. CI runs lint, typecheck and tests on every push.',
    created: [2900, 'you'], claimed: 2890, done: 2858,
    items: [t('Workspace and shared tsconfig', 2884), t('GitHub Actions: lint, typecheck, test', 2872), t('Dev containers for Postgres and Redis', 2862)],
    notes: [[2860, 'claude', 'CI is green on main. `pnpm dev` starts web, worker and both containers.']],
  },
  {
    key: 'model', title: 'Incident data model', column: 'done', assignee: 'claude', labels: ['api'],
    description: 'An incident has a status (investigating, identified, monitoring, resolved), affected components and a list of timestamped updates.',
    created: [2850, 'you'], claimed: 2840, done: 2690,
    items: [t('Schema and migration', 2810), t('Status transitions with guard rails', 2760), t('Seed data for local dev', 2700)],
  },
  {
    key: 'auth', title: 'Magic-link sign-in', column: 'done', assignee: 'claude', labels: ['api', 'web'],
    description: 'No passwords: a sign-in link by email, valid for 15 minutes and for one use.',
    depends: ['scaffold'],
    created: [1500, 'you'], claimed: 470, done: 330,
    items: [t('Token table and expiry', 450), t('Send the link through the notifier', 415), t('Sign-in page', 380), t('Rate limit per address', 352)],
    notes: [[335, 'claude', 'Links expire after 15 min and work once. Tested with the local SMTP catcher.']],
  },
  {
    key: 'invites', title: 'Team invites and roles', column: 'done', assignee: 'claude', labels: ['api', 'web'],
    description: 'Owners invite people by email. Roles: owner, editor (can post incident updates), viewer.',
    depends: ['auth'],
    created: [1450, 'you'], claimed: 320, done: 95,
    items: [
      t('Invite by email', 290),
      t('Roles: owner, editor, viewer', 240),
      t('Guard every write route', 200),
      t('Editors post updates', 185, 1),
      t('Viewers read only', 170, 1),
      t('Members page', 130),
      t('Revoke and resend invites', 108),
    ],
    notes: [[100, 'claude', 'Every write route checks the role now; the members page lists pending invites too.']],
  },
  {
    key: 'domain', title: 'Custom domain with TLS', column: 'waiting', assignee: 'claude', labels: ['infra'],
    description: 'Let a team serve its status page from `status.theirdomain.com`, with certificates issued and renewed automatically.',
    question: 'Which DNS provider should I support first for automatic records: Cloudflare or Route 53?',
    created: [1200, 'you'], claimed: 90, waiting: 6,
    items: [
      t('Domain settings form', 72),
      t('CNAME verification flow', 48),
      t('Poll until the record resolves', 31, 1),
      t('Show the record to add', 24, 1),
      t('ACME certificate issuance', 12),
      t('Provider API for automatic records'),
      t('Renewal job'),
    ],
    notes: [[7, 'claude', 'Verification and certificates work. Automatic records need a provider API, so I need a pick before going on.']],
  },

  // ── gemini: checks, then notifications (working) ──
  {
    key: 'probes', title: 'Uptime check worker', column: 'done', assignee: 'gemini', labels: ['api'],
    description: 'HTTP probes every 30 s from three regions. Two failures in a row open an incident; three passes close it.',
    created: [2845, 'you'], claimed: 2700, done: 1490,
    items: [t('Probe scheduler', 2500), t('Retry and timeout policy', 2100), t('Open and close incidents automatically', 1700), t('Unit tests for flapping checks', 1600)],
    notes: [[1500, 'gemini', 'Flapping guard added: a check has to fail twice in a row before it counts.']],
  },
  {
    key: 'regions', title: 'Region quorum for failures', column: 'done', assignee: 'gemini', labels: ['api'],
    description: 'One region failing is a network blip; two of three is an outage. Only open an incident on quorum.',
    depends: ['probes'],
    created: [1400, 'you'], claimed: 420, done: 262,
    items: [t('Collect results per region', 380), t('Quorum rule: two of three', 330), t('Show failing regions on the incident', 280)],
  },
  {
    key: 'notify', title: 'Slack and email notifications', column: 'doing', assignee: 'gemini', labels: ['api'],
    description: 'Subscribers get a message when an incident opens, changes status or resolves.',
    depends: ['probes'],
    created: [1480, 'you'], claimed: 250,
    items: [
      t('Notifier interface', 228),
      t('Slack webhook adapter', 176),
      t('Email adapter (SMTP)', 118),
      t('Templates', 64),
      t('Opened and resolved', 52, 1),
      t('Status changed', 38, 1),
      t('Unsubscribe link in every email', 2, 1),
      t('Digest for subscribers who mute updates'),
      t('Rate limit: one message per incident per 5 min'),
    ],
    notes: [[60, 'gemini', 'Slack and email both go out on open and resolve. Templates next, then the digest.']],
  },

  // ── aider: the public page (working) ──
  {
    key: 'layout', title: 'Status page layout', column: 'done', assignee: 'aider', labels: ['web'],
    description: 'Header with overall status, one row per component, incident history below.',
    created: [2600, 'you'], claimed: 2400, done: 1290,
    items: [t('Overall status banner', 2100), t('Component rows', 1700), t('Responsive down to 360 px', 1300)],
  },
  {
    key: 'bars', title: '90-day uptime bars', column: 'done', assignee: 'aider', labels: ['web'],
    description: 'One bar per day per component, coloured by the worst status that day, with a tooltip.',
    depends: ['layout'],
    created: [1280, 'you'], claimed: 400, done: 232,
    items: [t('Daily rollup query', 370), t('Bar component', 320), t('Tooltip with incidents that day', 268), t('Keyboard focus on bars', 240)],
  },
  {
    key: 'timeline', title: 'Incident timeline on the public page', column: 'doing', assignee: 'aider', labels: ['web'],
    description: 'Each incident shows its updates newest first, with the status at each step. Uses the incident model.',
    depends: ['model', 'layout'],
    created: [1270, 'you'], claimed: 220,
    items: [
      t('Timeline component', 196),
      t('Status chips', 150),
      t('Relative times ("12 min ago")', 74),
      t('Collapse resolved incidents', 30),
      t('Older than 7 days folded', 4, 1),
      t('"Show all" link', null, 1),
      t('Permalink per update'),
    ],
    notes: [[95, 'aider', 'Timeline renders from seed data with relative times. Folding old incidents next.']],
  },

  // ── opencode: API keys, then the public API (working) ──
  {
    key: 'keys', title: 'API keys for teams', column: 'done', assignee: 'opencode', labels: ['api'],
    description: 'Teams create read-only keys for their own scripts. Keys are shown once and stored hashed.',
    depends: ['invites'],
    created: [1100, 'you'], claimed: 360, done: 296,
    items: [t('Hashed key storage', 345), t('Create and revoke in settings', 322), t('Last-used timestamp', 300)],
  },
  {
    key: 'api', title: 'Public read-only API for incidents', column: 'doing', assignee: 'opencode', labels: ['api'],
    description: '`GET /v1/incidents` and `GET /v1/components`, cached for 30 s, so teams can embed their status elsewhere.',
    depends: ['model', 'keys'],
    created: [1090, 'you'], claimed: 285,
    items: [
      t('GET /v1/incidents', 252),
      t('GET /v1/components', 194),
      t('Cursor pagination', 122),
      t('Cache headers (30 s)', 56),
      t('OpenAPI document', 1),
      t('Rate limits per key'),
      t('Examples in the docs'),
    ],
  },

  // ── junie: staging, then the load test (working) ──
  {
    key: 'staging', title: 'Staging environment', column: 'done', assignee: 'junie', labels: ['infra'],
    description: 'A copy of production with its own database, deployed on every merge to main.',
    created: [1300, 'you'], claimed: 520, done: 398,
    items: [t('Terraform for the staging stack', 480), t('Deploy on merge to main', 440), t('Seeded with anonymised demo data', 405)],
  },
  {
    key: 'loadtest', title: 'Load test the check worker', column: 'doing', assignee: 'junie', labels: ['infra'],
    description: 'Ten thousand checks at a 30 s interval on one worker. Find where it falls over.',
    depends: ['probes', 'staging'],
    created: [700, 'gemini'], claimed: 365,
    items: [
      t('k6 script', 305),
      t('Ramp to 1,000 checks', 214),
      t('Ramp to 5,000 checks', 112),
      t('Profile the scheduler hot path', 8),
      t('Ramp to 10,000 checks'),
      t('Write up the numbers'),
    ],
    notes: [[110, 'junie', '5,000 checks hold with p95 at 180 ms. The scheduler starts to lag past 6,000; profiling it.']],
  },

  // ── kiro: holds a card but has gone quiet ──
  {
    key: 'retention', title: 'Metrics retention policy', column: 'done', assignee: 'kiro', labels: ['api'],
    description: 'Raw probe results for 7 days, 5-minute rollups for 90 days, daily rollups forever.',
    created: [1350, 'you'], claimed: 700, done: 598,
    items: [t('Rollup jobs', 660), t('Delete raw results after 7 days', 615)],
  },
  {
    key: 'chart', title: 'Response-time chart per region', column: 'doing', assignee: 'kiro', labels: ['web'],
    description: 'p50 and p95 for the last 24 h, one line per region, on the component detail page.',
    depends: ['probes', 'retention'],
    created: [1400, 'you'], claimed: 190,
    items: [t('Aggregate query (5-min buckets)', 152), t('Chart component', 118), t('Empty and loading states'), t('Region legend')],
    notes: [[42, 'kiro', 'Chart draws, but the p95 line looks wrong for the Asia region. Checking the rollup before going on.']],
  },

  // ── roo: finished a while ago (its lane folds to a strip) ──
  {
    key: 'favicon', title: 'Favicon shows the overall status', column: 'done', assignee: 'roo', labels: ['web'],
    description: 'Green, amber or red dot on the favicon so a pinned tab tells you the state.',
    created: [900, 'you'], claimed: 260, done: 198,
    items: [t('Three favicon variants', 240), t('Swap on status change', 205)],
  },
  {
    key: 'dark', title: 'Dark theme for the status page', column: 'done', assignee: 'roo', labels: ['web'],
    description: 'Follow the visitor\'s system setting. Keep the status colours readable on both.',
    created: [650, 'you'], claimed: 180, done: 25,
    items: [t('Colour tokens', 150), t('Follow the system setting', 96), t('Contrast check on status colours', 61), t('Screenshots for the docs', 31)],
  },

  // ── windsurf: has just finished ──
  {
    key: 'a11y', title: 'Accessibility pass on the public page', column: 'done', assignee: 'windsurf', labels: ['web'],
    description: 'Screen reader labels, focus order and colour that is never the only signal.',
    created: [800, 'you'], claimed: 240, done: 148,
    items: [t('Landmarks and labels', 210), t('Focus order', 176), t('Status text beside every colour', 152)],
  },
  {
    key: 'badge', title: 'Embeddable status badge', column: 'done', assignee: 'windsurf', labels: ['web', 'api'],
    description: 'An SVG badge teams can put in a README: "status: operational".',
    depends: ['model'],
    created: [600, 'you'], claimed: 70,
    done: 3,
    items: [t('SVG endpoint', 52), t('Cache for 60 s', 33), t('Snippet in settings', 14), t('Light and dark variants', 6)],
    notes: [[4, 'windsurf', 'Badge is live on staging. Snippet copies Markdown or HTML.']],
  },

  // ── tabnine and sweep: not seen for a day (fold into "inactive") ──
  {
    key: 'logo', title: 'Logo and favicon set', column: 'done', assignee: 'tabnine', labels: ['web'],
    description: 'A simple pulse mark in three sizes.',
    created: [2500, 'you'], claimed: 2300, done: 2100,
    items: [t('Mark in SVG', 2200), t('Sizes 16, 32 and 180', 2120)],
  },
  {
    key: 'hero', title: 'Landing page hero', column: 'done', assignee: 'tabnine', labels: ['web'],
    description: 'One sentence, one screenshot, one button.',
    created: [2400, 'you'], claimed: 2050, done: 1900,
    items: [t('Copy', 2000), t('Screenshot', 1950)],
  },
  {
    key: 'deps', title: 'Dependency upgrades', column: 'done', assignee: 'sweep', labels: ['infra'],
    description: 'Weekly bump of patch and minor versions, one PR, tests must pass.',
    created: [1800, 'you'], claimed: 1790, done: 1700,
    items: [t('Patch and minor bumps', 1760), t('Lockfile refresh', 1720)],
  },

  // ── you ──
  {
    key: 'pricing', title: 'Pricing page copy', column: 'waiting', assignee: 'you', labels: ['docs'],
    description: 'Free for one page and five checks. Team plan for more. Draft is in the Standups page.',
    created: [900, 'you'], claimed: 890, waiting: 598,
    items: [t('Draft', 600), t('Review with a friendly customer')],
  },

  // ── To do ──
  {
    key: 'maintenance', title: 'Scheduled maintenance windows', column: 'todo', labels: ['api'],
    description: 'Announce planned downtime ahead of time; checks inside the window do not open incidents.',
    depends: ['api'], created: [1000, 'you'],
    items: [t('Window model'), t('Mute checks inside a window'), t('Announce to subscribers')],
  },
  {
    key: 'webhooks', title: 'Outgoing webhooks for subscribers', column: 'todo', labels: ['api'],
    description: 'Signed POST on every incident change, retried with backoff.',
    depends: ['notify'], created: [640, 'gemini'], items: [],
  },
  {
    key: 'postmortem', title: 'Postmortem template on resolved incidents', column: 'todo', labels: ['web', 'docs'],
    description: 'After an incident resolves, editors can attach a short write-up: impact, cause, what changes.',
    depends: ['timeline'], created: [560, 'you'], items: [],
  },
  {
    key: 'csv', title: 'Export incident history as CSV', column: 'todo', labels: ['api'],
    description: 'For teams who report uptime to their own customers.',
    created: [520, 'you'], items: [],
  },
  {
    key: 'guide', title: 'Self-hosting guide', column: 'todo', labels: ['docs'],
    description: 'Docker Compose file, environment variables, and how to point the worker at your own SMTP server.',
    depends: ['notify'], created: [500, 'you'], items: [],
  },
  {
    key: 'i18n', title: 'Translate the public page', column: 'todo', labels: ['web'],
    description: 'Status words and dates in the visitor\'s language; start with German, French and Spanish.',
    created: [300, 'you'], items: [],
  },
];

/** The card's history, oldest first: [minutesAgo, actor, type, extra?]. */
function historyOf(card) {
  const agent = card.assignee;
  const history = [[card.created[0], card.created[1], 'created']];
  if (card.claimed != null && agent) {
    if (agent !== 'you') history.push([card.claimed, agent, 'claimed']);
    history.push([card.claimed - 0.5, agent, 'moved', { from: 'todo', to: 'doing' }]);
  }
  for (const entry of card.items) {
    if (entry.doneAgo != null) history.push([entry.doneAgo, agent, 'checked', { text: entry.text }]);
  }
  for (const [ago, author] of card.notes ?? []) history.push([ago, author, 'noted']);
  if (card.done != null) history.push([card.done, agent, 'moved', { from: 'doing', to: 'done' }]);
  if (card.waiting != null) history.push([card.waiting, agent, 'moved', { from: 'doing', to: 'waiting' }]);
  history.push(...(card.extra ?? []));
  return history.sort((a, b) => b[0] - a[0]);
}

export function buildBoard() {
  const ids = new Map(CARDS.map((card, i) => [card.key, `pulse-${String(i + 1).padStart(2, '0')}`]));
  const events = [];
  const cards = CARDS.map((card, i) => {
    const id = ids.get(card.key);
    const history = historyOf(card);
    const checklist = card.items.map((entry, j) => ({
      id: `${id}-i${j + 1}`, text: entry.text, done: entry.doneAgo != null, ...(entry.depth ? { depth: entry.depth } : {}),
    }));
    const notes = (card.notes ?? []).map(([ago, author, text], j) => ({ id: `${id}-n${j + 1}`, author, at: at(ago), text }));
    for (const [ago, actor, type, extra] of history) {
      events.push({ at: at(ago), actor, type, cardId: id, ...(extra ?? {}) });
    }
    const last = Math.min(...history.map((h) => h[0]));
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
      createdBy: card.created[1],
      createdAt: at(card.created[0]),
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
