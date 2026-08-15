/**
 * Unify integration boundary.
 *
 * Today this reads a recorded, Unify-shaped response so the hackathon demo is
 * deterministic. Replace DEMO_ENDPOINT with a server-side `/api/unify/sync`
 * route when workspace credentials are available. Never put API keys here.
 */
const DEMO_ENDPOINT = '/demo/unify-signals.json'

export async function syncUnifySignals() {
  const response = await fetch(DEMO_ENDPOINT, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Connector returned ${response.status}`)
  const payload = await response.json()
  if (payload.provider !== 'unify' || !Array.isArray(payload.accounts)) {
    throw new Error('Unexpected connector response')
  }
  return payload
}
