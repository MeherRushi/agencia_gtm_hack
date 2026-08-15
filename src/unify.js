/**
 * Unify integration boundary.
 *
 * Today this reads a recorded, Unify-shaped response so the hackathon demo is
 * deterministic. Replace DEMO_ENDPOINT with a server-side `/api/unify/sync`
 * route when workspace credentials are available. Never put API keys here.
 */
const DEMO_ENDPOINT = '/api/signals'

export async function syncUnifySignals() {
  const response = await fetch(DEMO_ENDPOINT, { cache: 'no-store' })
  if (!response.ok) throw new Error(`Connector returned ${response.status}`)
  const payload = await response.json()
  if (payload.provider !== 'unify' || !Array.isArray(payload.accounts)) {
    throw new Error('Unexpected connector response')
  }
  return payload
}

export async function getIntegrationStatus() {
  const response = await fetch('/api/status', { cache: 'no-store' })
  if (!response.ok) throw new Error(`Status endpoint returned ${response.status}`)
  return response.json()
}

export async function createUnifyTask(payload) {
  const response = await fetch('/api/unify/tasks', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || `Unify returned ${response.status}`)
  return result
}
