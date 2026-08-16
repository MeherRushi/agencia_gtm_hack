# Agency Growth Signals

An interactive hackathon MVP that combines agency first-party performance data with Unify-style company signals to identify and action client expansion opportunities.

## Run locally

```bash
pnpm install
pnpm dev
```

Then open `http://localhost:8000`.

The Node server hosts both the frontend and backend API. Copy `.env.example` to `.env` only for reference; export secrets in your shell or deployment environment. Never commit them.

```bash
export ENABLE_EXTERNAL_APIS=true
export UNIFY_API_KEY='...'
export OPENAI_API_KEY='...'
pnpm dev
```

- External APIs are disabled by default, even if credentials are inherited from the shell. `ENABLE_EXTERNAL_APIS=true` is required before any API call can occur.
- `UNIFY_API_KEY` enables server-side Data and Tasks API access.
- `OPENAI_API_KEY` enables grounded AI briefs; without it the app uses an explicitly labelled deterministic fallback.
- External company research/enrichment is performed through Unify Agent/MCP, then ingested by the app. The Data API itself stores records but does not replace Agent research.

## Demo flow

1. Start on **Portfolio dashboard**: 100 monitored accounts and 8 high-confidence opportunities.
2. Select **Acme** and walk through its five signals and explainable 94/100 score.
3. Click **Generate** to create the four-part AI explanation.
4. Open the content pack to show email, LinkedIn message, meeting agenda and account brief.
5. Click **Approve & launch Play** to demonstrate the human-review activation gate.
6. Open **Plays** and **Tasks & outcomes** to show lifecycle visibility.
7. Open **Signal sources** to explain agency data, Unify Agent/MCP, Unify APIs and AI reasoning.

## Backend API

The demo server exposes:

- `GET /api/accounts`
- `GET /api/accounts/:id`
- `GET /api/accounts/:id/signals`
- `GET /api/accounts/:id/content`
- `GET /api/opportunities`
- `GET/POST /api/plays`
- `GET /api/outcomes`
- `GET /api/status`
- `POST /api/ai/brief`
- `POST /api/unify/accounts/upsert`
- `POST /api/unify/tasks`

## Adding clients

Open **Client accounts** and choose either:

- **Add client** for one account, or
- **Import CSV** to paste rows containing company, domain, ROAS, spend growth, conversion growth and an assumed external signal.

The free hosted demo stores imports in the browser so they survive refreshes on that device. The backend also validates and scores each row, but free serverless instances do not provide a durable database.

## Unify status

The app runs safely without a Unify key using clearly labelled assumed demo evidence. When `UNIFY_API_KEY` is configured server-side, it verifies the workspace through the Data API and enables real record/task routes. Research signals still require a Unify Agent/MCP enrichment run; the app never labels assumed evidence as live enrichment.

## GTM Copilot chat

The floating chat assistant has two explicit modes:

- **Demo:** answers deterministic questions about the seeded portfolio.
- **Unify MCP:** with `UNIFY_MCP_API_KEY` configured server-side, starts a read-only Unify Agent run, polls it, returns the result, and links to its Unify thread.

Chat prompts are guarded against writes, paid enrichment, Play launches, enrollment, or sending. Those actions remain separate and human-approved.

## Sharing the demo

- Vercel provides a permanent free URL after a one-time sign-in and deployment claim.
- For a no-account temporary URL while the local server is running, use a tunnel such as Pinggy.
- The deployed application defaults to demo mode unless server-side secrets are configured.

All client data is synthetic. **Sync Unify signals** fetches a recorded Unify-shaped response from `demo/unify-signals.json` through the adapter in `src/unify.js`. The UI labels this as a demo connector. Replace that adapter endpoint with a server-side authenticated route for live workspace data; never expose an Unify API key in browser code.
