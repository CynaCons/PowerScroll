/** The demo notebook's plan page: a PLAN.md in the format powerplan reads. */
export const PLAN_SOURCE = `# Pulse — Plan

**Goal:** A status page a small team can set up in ten minutes and forget about.

## v0.1 - Status page MVP
> Checks, incidents and a public page. Enough for one team to use every day.

### v0.1.0 - Foundations (COMPLETE)
**Goal:** A repository every agent can build and test on its own.
- [x] Monorepo with web, worker and db packages [agent: claude]
- [x] CI: lint, typecheck and tests on every push [agent: claude]
- [x] Incident data model and migrations [agent: claude]

### v0.1.1 - Checks (COMPLETE)
**Goal:** Know within a minute when something is down.
- [x] HTTP probes every 30 s from three regions [agent: gemini]
- [x] Open and close incidents automatically [agent: gemini]
- [x] Flapping guard: two failures before an incident [agent: gemini]

### v0.1.2 - Public page (ACTIVE)
**Goal:** Visitors see what is up, what is down, and what is being done about it.
- [x] Status page layout with 90-day uptime bars [agent: aider]
- [ ] Incident timeline on the public page [agent: aider]
- [ ] Response-time chart per region [agent: claude]
- [ ] Owner request: pick the DNS provider for custom domains
- [ ] Custom domain with TLS [agent: claude]

### v0.1.3 - Notifications (NEXT)
**Goal:** Subscribers hear about an incident before they notice it.
- [ ] Slack and email notifications [agent: gemini]
- [ ] Rate limit: one message per incident per 5 min
- [ ] Owner report: try the full flow with a real outage drill

## v0.2 - Teams
> More than one page, more than one person.

### v0.2.0 - Accounts and roles
- [ ] Invite teammates by email
- [ ] Viewer, editor and owner roles

### v0.2.1 - Public API
- [ ] Read-only incidents and components endpoints
- [ ] Scheduled maintenance windows

## Backlog
- Dark theme for the status page
- Self-hosting guide
- Load test the check worker
- Embeddable status badge
`;
