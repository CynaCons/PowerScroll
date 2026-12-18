/** The demo notebook's plan page: a PLAN.md in the format powerplan reads. */
export const PLAN_SOURCE = `# Pulse — Plan

**Goal:** A status page a small team can set up in ten minutes and forget about.
**Agent:** claude

## v0.1 - Status page MVP
> Checks, incidents and a public page. Enough for one team to use every day.

### v0.1.0 - Foundations (COMPLETE)
**Goal:** A repository every agent can build and test on its own.
- [x] Monorepo with web, worker and db packages [agent: claude]
  - [x] Shared tsconfig and lint rules
  - [x] Dev containers for Postgres
- [x] CI: lint, typecheck and tests on every push [agent: claude]
- [x] Incident data model and migrations [agent: claude]
  - [x] Status transitions with guard rails
  - [x] Seed data for local dev

### v0.1.1 - Checks (COMPLETE)
**Goal:** Know within a minute when something is down.
- [x] HTTP probes every 30 s from three regions [agent: gemini]
  - [x] Probe scheduler
  - [x] Retry and timeout policy
- [x] Open and close incidents automatically [agent: gemini]
- [x] Flapping guard: two failures before an incident [agent: gemini]
- [x] Owner report: watched a real outage open an incident in 48 s

### v0.1.2 - Public page (ACTIVE)
**Goal:** Visitors see what is up, what is down, and what is being done about it.
- [x] Status page layout with 90-day uptime bars [agent: aider]
- [x] Component groups (API, Dashboard, Webhooks) [agent: aider]
- [ ] Incident timeline on the public page [agent: aider]
  - [x] Timeline component
  - [x] Status chips
  - [ ] Relative times ("12 min ago")
  - [ ] Collapse resolved incidents
- [ ] Response-time chart per region [agent: claude]
  - [x] Aggregate query (5-min buckets)
  - [ ] Chart component
  - [ ] Empty and loading states
- [ ] Owner request: pick the DNS provider for custom domains
- [ ] Custom domain with TLS [agent: claude]
- [ ] Dark theme that follows the visitor's system [agent: aider]

### v0.1.3 - Notifications (NEXT)
**Goal:** Subscribers hear about an incident before they notice it.
- [ ] Slack and email notifications [agent: gemini]
  - [x] Notifier interface
  - [x] Slack webhook adapter
  - [ ] Email adapter (SMTP)
- [ ] Rate limit: one message per incident per 5 min [agent: gemini]
- [ ] Subscribe form with double opt-in [agent: aider]
- [ ] Owner report: try the full flow with a real outage drill

### v0.1.4 - Launch (NEXT)
**Goal:** Ten teams use it every day without asking us anything.
- [ ] Pricing page and checkout
- [ ] Self-hosting guide with a Docker Compose file
- [ ] Load test: 10,000 checks on one worker [agent: gemini]
- [ ] Owner request: approve the launch post

## v0.2 - Teams
> More than one page, more than one person.

### v0.2.0 - Accounts and roles
- [ ] Invite teammates by email
- [ ] Viewer, editor and owner roles
- [ ] Audit log of status changes

### v0.2.1 - Public API
- [ ] Read-only incidents and components endpoints
- [ ] Scheduled maintenance windows
- [ ] Embeddable status badge

## Backlog
- SMS notifications
- Status page translations
- Import checks from another uptime tool
- Private status pages behind a login
`;
