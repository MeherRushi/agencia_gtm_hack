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
export UNIFY_API_KEY='...'
export OPENAI_API_KEY='...'
pnpm dev
```

- `UNIFY_API_KEY` enables server-side Data and Tasks API access.
- `OPENAI_API_KEY` enables grounded AI briefs; without it the app uses an explicitly labelled deterministic fallback.
- External company research/enrichment is performed through Unify Agent/MCP, then ingested by the app. The Data API itself stores records but does not replace Agent research.

## Demo flow

1. Click **Run signal scan** to show signal collection and pipeline impact.
2. Select **Arcadia Labs** and walk through its explainable 92/100 score.
3. Open **Scoring model** to demonstrate transparent weighting.
4. Click **Preview outreach** to show grounded personalization.
5. Approve the draft to create a human-reviewed account-manager task.

All client data is synthetic. **Sync Unify signals** fetches a recorded Unify-shaped response from `demo/unify-signals.json` through the adapter in `src/unify.js`. The UI labels this as a demo connector. Replace that adapter endpoint with a server-side authenticated route for live workspace data; never expose an Unify API key in browser code.
