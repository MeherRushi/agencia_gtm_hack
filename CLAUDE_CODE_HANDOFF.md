# Agency Growth Signals — Claude Code Handoff

## 1. Objective

Build a hackathon MVP that helps digital marketing agencies find expansion revenue in existing client accounts.

The product combines:

1. First-party agency performance data: ad spend, ROAS, conversions, CAC, campaign growth and agency revenue.
2. External Unify GTM signals: funding, marketing hiring, leadership changes, headcount growth, market expansion, technology changes and relevant website/company activity.

It must turn those inputs into an explainable opportunity and a human-approved GTM action:

```text
Signal → Score → Explanation → Recommendation → Content → Unify Play/task → Outcome
```

The demo must never imply that recorded or synthetic data is live.

## 2. Repository

- GitHub: https://github.com/MeherRushi/agencia_gtm_hack
- Local path: `/Users/meherrushi/project/gtm_hackathon`
- Branch: `main`
- Current prototype: http://localhost:8000

Run the current app:

```bash
cd /Users/meherrushi/project/gtm_hackathon
python3 -m http.server 8000
```

Or, when Node tooling is available:

```bash
pnpm install
pnpm dev
```

## 3. Current implementation

The repository currently contains a dependency-light JavaScript prototype.

| File | Purpose |
|---|---|
| `index.html` | Browser entry point and startup error display |
| `src/main.js` | Entire dashboard rendering and UI interactions |
| `src/data.js` | Five synthetic client accounts and first-party metrics |
| `src/style.css` | Main visual system |
| `src/signals.css` | Signal-source and evidence visualization |
| `src/unify.js` | Unify adapter boundary |
| `demo/unify-signals.json` | Recorded Unify-shaped response; not live data |
| `README.md` | Local run and demo instructions |

Already working:

- Ranked account opportunity inbox
- Search and score filters
- Account-level expansion score
- Separation of agency and Unify-shaped signals
- Signal evidence timeline and weighted composition bar
- Recommended offer and estimated annual value
- Suggested decision-maker
- Personalized email preview
- Human approval/task interaction in local UI state
- Recorded demo sync through `src/unify.js`

Not working or not implemented:

- Live Unify MCP/API data
- Real Unify task, Play or sequence preview creation
- Functional sidebar routes/screens
- Persistent state
- CSV ingestion
- LinkedIn message and meeting agenda outputs
- Opportunity lifecycle/outcome tracking
- Public deployment

## 4. Product language

- **Agency:** a business that manages advertising/marketing for client companies.
- **ROAS:** return on advertising spend. `attributed revenue / ad spend`. A value of `4×` means €4 attributed revenue per €1 spent.
- **Agency data:** private campaign data owned by the agency or imported from ad/reporting systems.
- **Unify signals:** external company/person enrichment and GTM activity obtained through Unify.
- **Play:** a Unify workflow that turns qualifying conditions into research, routing, tasks or outreach.
- **Sequence preview:** generated per-person outreach that has not been enrolled or sent.

## 5. Target user and job

Primary user: agency account manager.

Job to be done:

> When a client enters a growth phase, tell me what changed, why it matters, what service to recommend, whom to contact and what to say.

Secondary users: agency founder and Head of Growth, who need portfolio-level pipeline visibility and a repeatable expansion process.

## 6. MVP user journey

1. Import or select a universe of existing client companies.
2. Attach first-party performance metrics.
3. Enrich known client domains through Unify.
4. Normalize external and internal events into signals.
5. Calculate a transparent 0–100 expansion score.
6. Explain `what changed`, `why it matters`, `why now` and `what to do`.
7. Recommend a commercially specific expansion offer.
8. Generate an account brief, email, LinkedIn message and meeting agenda.
9. Require human approval.
10. Create a real Unify task or sequence preview. Do not enroll/send automatically.
11. Track status and eventual revenue outcome.

## 7. Unify integration

### MCP setup

Official documentation:

https://docs.unifygtm.com/developers/mcp/getting-started#codex

For Claude Code, install the official plugin and authenticate:

```bash
claude plugin marketplace add unifygtm/agent-plugins --scope user
claude plugin install unify@unify-plugins --scope user
```

Fully restart Claude Code, run `/mcp`, and complete the Unify login.

Remote MCP endpoint:

```text
https://mcp.unifygtm.com/mcp
```

Use the official Unify skills and the `run_agent → poll_agent → answer_question → read_agent_results` lifecycle. The relevant skills are `unify`, `agent-runs`, `enrichment`, `data-tables`, `outreach` and optionally `crm`.

### First live read-only run

Use this brief after MCP tools are available:

> Enrich these five known client domains for recent funding, headcount growth, marketing and growth hiring, senior marketing leadership changes, relevant job postings, technographic changes, market-expansion evidence and available company activity. Return the results as a DataTable with one row per company and evidence, detected date/recency, source category and confidence for every signal. Prefer free Universal Data first and cap paid enrichment at a small explicit amount. Perform no writes, outreach, enrollment or sending.

Use real domains supplied by the user or five clearly marked demo companies that Unify can resolve. Do not claim synthetic domains were enriched successfully.

### Action run

Once an opportunity is approved:

- Preferred first action: create a one-off account-manager task, if the workspace supports it.
- Alternative: generate a per-prospect sequence preview and stop for review.
- Never enroll or send without explicit user authorization.
- Enrich and verify a work email before any sequence action.

### Standalone deployed app

MCP is for agent-driven development/operation. A public web app should use a server-side integration, never browser-held credentials.

```text
Browser → server API → Unify public API/agent integration
```

Store secrets only in server-side environment variables. Never commit, print or expose API keys. The public API uses `X-API-Key` where supported. Generate keys from Unify Settings → Developers.

## 8. Signal model

### First-party agency signals

| Signal | Example calculation |
|---|---|
| Spend momentum | `(current_30d_spend - prior_30d_spend) / prior_30d_spend` |
| Sustained ROAS | ROAS above target for 8–12 weeks |
| Conversion growth | Quarter-over-quarter or trailing-period change |
| CAC improvement | Declining CAC with stable quality |
| Campaign growth | More qualified volume without efficiency loss |
| Account value | Current agency revenue and realistic expansion ARR |

For the MVP, use synthetic data or CSV upload. Label it accurately.

### External Unify signals

- Recent funding
- Marketing/growth job postings or hires
- New CMO, VP Marketing, Head of Growth or equivalent
- Company/headcount growth
- Entry into new markets
- Technology adoption/change
- Relevant website/company activity when available in the workspace

Every signal should contain:

```ts
type Signal = {
  id: string
  accountId: string
  category: string
  source: 'agency' | 'unify'
  label: string
  evidence: string
  detectedAt?: string
  recencyDays?: number
  confidence: number
  scoreImpact: number
}
```

## 9. Scoring model

Do not train an ML model for the hackathon. Use a transparent rules engine.

Baseline weights:

| Component | Max points |
|---|---:|
| Campaign performance | 30 |
| Spend momentum | 20 |
| Funding | 20 |
| Marketing/growth hiring | 15 |
| Leadership change | 10 |
| Company/market/technology momentum | 5 |

Recommended formula:

```text
signal contribution = base weight × strength × recency multiplier × confidence
```

Recency multiplier:

- 0–14 days: 1.0
- 15–30 days: 0.85
- 31–60 days: 0.65
- 61–90 days: 0.4
- Older: 0.2 or ignore

Thresholds:

- 80–100: high intent
- 65–79: emerging opportunity
- Below 65: monitor

Required trigger for a high-confidence expansion opportunity:

- At least one meaningful first-party signal, and
- At least one independent Unify signal, and
- No suppression rule applies.

Suppression rules:

- Recently contacted
- Active expansion opportunity already exists
- Account owner marked not a fit
- Insufficient evidence/confidence
- Negative campaign performance that makes expansion inappropriate

Every score must show the evidence and contribution. Never show an unexplained score.

## 10. Recommendation mapping

| Signal combination | Suggested offer |
|---|---|
| Strong ROAS + rising spend | Increase media budget |
| New market + strong home-market results | Regional launch campaign |
| Funding + growth hiring | Expand channel mix/scope |
| New CMO | Strategy review and roadmap |
| New lifecycle technology + acquisition growth | Lifecycle/retention service |
| Enterprise sales hiring + intent technology | ABM pilot |
| Creative fatigue + product launch | Creative refresh |

Recommendations must be specific, commercially plausible and grounded in actual evidence.

## 11. Core data model

```ts
type Account = {
  id: string
  companyName: string
  domain: string
  industry?: string
  employees?: number
  owner: string
  monthlyRevenue?: number
  currentAgencyRevenue?: number
}

type Performance = {
  accountId: string
  adSpend: number
  roas: number
  conversions: number
  cac?: number
  spendGrowth: number
  conversionGrowth: number
  sustainedPerformanceWeeks?: number
}

type Opportunity = {
  id: string
  accountId: string
  expansionScore: number
  opportunityType: string
  estimatedAnnualValue: number
  confidence: 'low' | 'medium' | 'high' | 'very_high'
  whatChanged: string
  whyItMatters: string
  whyNow: string
  recommendedAction: string
  status: 'monitoring' | 'ready' | 'approved' | 'task_created' | 'preview_created' | 'meeting_booked' | 'proposal_sent' | 'won' | 'lost'
}

type Outcome = {
  opportunityId: string
  playLaunched: boolean
  meetingBooked: boolean
  opportunityCreated: boolean
  proposalSent: boolean
  dealWon: boolean
  revenue?: number
}
```

## 12. Required UI

### Growth Signals

- Portfolio KPIs
- Ranked opportunity inbox
- Filters by high/emerging/monitor
- Account detail with score, value and confidence
- Clear distinction between agency data and Unify data
- Evidence timeline with recency and confidence
- Four-part explanation: what changed, why it matters, why now, what to do
- Human-approved action

### Client Accounts

- All monitored accounts
- Owner, domain, performance snapshot and connection status
- CSV import for first-party metrics, if time permits

### Plays

- Trigger conditions
- Suppression conditions
- Recommended action
- Activation history/status

### Tasks

- Pending and completed AM tasks
- Source opportunity and owner
- Link/reference to Unify task when real

### Signal Sources

- Agency CSV/ad data status
- Unify connection status
- Last successful sync
- Signal counts by source and type
- Clearly show demo, degraded or live mode

### Scoring Model

- Weights, recency rules and thresholds
- Explanation of why a given account received its score

Navigation must work. Do not leave decorative dead links.

## 13. Content outputs

For an approved opportunity, produce:

1. Account brief
2. Personalized email
3. LinkedIn message
4. Meeting agenda

All content must reference only verified signals. Label generated content and require review.

## 14. Technical implementation recommendation

Keep the current Vite/JavaScript frontend for speed. Add a minimal backend only when needed for secrets, persistence or deployed API access.

Suggested structure:

```text
src/
  components/
  pages/
  services/
    unify.js
    scoring.js
  data/
api/                  # server-side endpoints for deployment
  unify/
    sync.js
    tasks.js
demo/                 # explicit fallback fixtures
```

The application must support two explicit modes:

```text
DEMO: recorded fixture, visibly labeled
LIVE: authenticated server/Unify response, visibly labeled
```

Never silently fall back from live to demo data.

## 15. Acceptance criteria

The hackathon MVP is complete when a judge can:

1. See a portfolio of existing clients.
2. Select one account with first-party performance data.
3. See at least one real Unify-enriched external signal.
4. Understand exactly how the score was calculated.
5. Read what changed, why it matters, why now and what to sell.
6. Review account brief, email, LinkedIn message and meeting agenda.
7. Approve an action.
8. Observe creation of a real Unify AM task or sequence preview.
9. See the opportunity move to an activated state.
10. See a clearly labeled estimated pipeline contribution.

No email needs to be sent. A preview or task is sufficient and safer.

## 16. Delivery priorities

### P0 — do next

1. Authenticate Unify MCP in Claude Code.
2. Run one read-only enrichment against a small client universe.
3. Load and normalize returned DataTable rows.
4. Replace recorded external signals for at least one account.
5. Add four-part AI explanation.
6. Add LinkedIn and meeting-agenda outputs.
7. Create one real human-approved Unify task or sequence preview.
8. Make sidebar navigation functional.
9. Commit and push each coherent milestone.

### P1

- CSV upload
- Persistence
- Outcome funnel
- Public deployment
- Better responsive behavior

### Out of scope

- Full CRM
- Ad attribution platform
- Sophisticated ML
- Autonomous sending
- Dozens of integrations

## 17. Public deployment

After the live workflow works locally, deploy to Vercel or an equivalent platform.

Requirements:

- Build command: `pnpm build`
- Output directory: `dist`
- Server-side secrets only
- No credentials in source or `VITE_*` variables
- Include a visible mode badge
- Use a stable shareable URL

Do not publish a build that claims live Unify integration while using recorded JSON.

## 18. Git workflow

Before editing:

```bash
git pull --ff-only
git status
```

Preserve existing work. Commit small coherent changes and push to `main` for the hackathon unless the user requests branches/PRs.

Repository:

```text
https://github.com/MeherRushi/agencia_gtm_hack.git
```

## 19. Ready-to-paste Claude Code prompt

```text
Open /Users/meherrushi/project/gtm_hackathon and read CLAUDE_CODE_HANDOFF.md completely. Continue the Agency Growth Signals hackathon MVP.

First inspect the repository and preserve existing work. Use the installed official Unify plugin. Verify Unify MCP authentication using a read-only capability check. Do not fabricate live results, perform writes, enroll prospects or send outreach.

Then run a small read-only Unify Agent enrichment for a user-approved set of known client domains. Request funding, marketing/growth hiring, leadership changes, headcount growth, job postings, technographics and market-expansion evidence, with recency and confidence. Prefer free sources and cap any paid enrichment. Return a DataTable and load its rows.

Integrate at least one real Unify-enriched account into the app while retaining an explicitly labeled demo fallback. Preserve the separation between first-party agency metrics and Unify external signals. Implement the four-part explanation (what changed, why it matters, why now, what to do), LinkedIn message and meeting agenda. If the user approves, create one Unify account-manager task or sequence preview, stopping before enrollment/sending.

Make sidebar navigation functional, validate the app, update README/status documentation, commit coherent changes and push to origin/main. Never place API keys in frontend code or Git.
```

## 20. Demo narrative

> An account manager opens Agency Growth Signals on Monday morning. Instead of manually reviewing every client, they see which clients are ready to grow. Arcadia has sustained 4.8× ROAS while increasing spend; Unify detects a recent funding event, growth hiring and headcount expansion. The system explains the evidence, assigns a transparent score, recommends a 30% budget increase and ABM test, identifies the right decision-maker, and prepares an account brief and outreach. The account manager approves a Unify task or preview—nothing is sent automatically. The opportunity becomes measurable expansion pipeline.

