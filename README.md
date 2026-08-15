# Agency Growth Signals

An interactive hackathon MVP that combines agency first-party performance data with Unify-style company signals to identify and action client expansion opportunities.

## Run locally

```bash
npm install
npm run dev
```

Then open the URL printed by Vite (normally `http://localhost:5173`).

## Demo flow

1. Click **Run signal scan** to show signal collection and pipeline impact.
2. Select **Arcadia Labs** and walk through its explainable 92/100 score.
3. Open **Scoring model** to demonstrate transparent weighting.
4. Click **Preview outreach** to show grounded personalization.
5. Approve the draft to create a human-reviewed account-manager task.

All client data is synthetic. **Sync Unify signals** fetches a recorded Unify-shaped response from `demo/unify-signals.json` through the adapter in `src/unify.js`. The UI labels this as a demo connector. Replace that adapter endpoint with a server-side authenticated route for live workspace data; never expose an Unify API key in browser code.
