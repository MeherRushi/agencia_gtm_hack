import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const port = Number(process.env.PORT || 8000)
const unifyKey = process.env.UNIFY_API_KEY
const openAIKey = process.env.OPENAI_API_KEY
const openAIModel = process.env.OPENAI_MODEL || 'gpt-5-mini'

const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' }

function json(res, status, value) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
  res.end(JSON.stringify(value))
}

async function body(req) {
  const chunks = []
  for await (const chunk of req) chunks.push(chunk)
  if (!chunks.length) return {}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'))
}

async function unify(path, options = {}) {
  if (!unifyKey) throw Object.assign(new Error('UNIFY_API_KEY is not configured'), { status: 503 })
  const response = await fetch(`https://api.unifygtm.com${path}`, {
    ...options,
    headers: { 'x-api-key': unifyKey, 'content-type': 'application/json', ...(options.headers || {}) }
  })
  const payload = await response.json().catch(() => ({ message: response.statusText }))
  if (!response.ok) throw Object.assign(new Error(payload.message || `Unify returned ${response.status}`), { status: response.status, details: payload })
  return payload
}

function fallbackBrief(account) {
  const agency = account.signals.filter(s => ['performance', 'spend'].includes(s.type))
  const external = account.signals.filter(s => !['performance', 'spend'].includes(s.type))
  const topAgency = agency[0]?.label || 'Campaign performance is trending positively'
  const topExternal = external.slice(0, 2).map(s => s.label.toLowerCase()).join(' and ') || 'business momentum is increasing'
  return {
    mode: 'grounded-template',
    whatChanged: account.signals.slice(0, 3).map(s => s.label).join('; ') + '.',
    whyItMatters: `${topAgency}, indicating the account may be able to absorb additional marketing investment without sacrificing efficiency.`,
    whyNow: `The performance signal coincides with ${topExternal}, creating a timely commercial decision window.`,
    whatToDo: `${account.recommendation}. ${account.action}`,
    accountBrief: `${account.company} is a ${account.confidence.toLowerCase()}-confidence expansion opportunity scoring ${account.score}/100. ${account.signals.length} independent signals support ${account.recommendation.toLowerCase()}.`,
    linkedin: `Hi ${account.contact.name.split(' ')[0]} — we’ve seen strong momentum in ${account.company}’s campaigns alongside recent business growth. We have a focused idea to ${account.recommendation.toLowerCase()}. Open to a short strategy review?`,
    agenda: ['Review recent business changes', 'Validate campaign performance and capacity', `Discuss: ${account.recommendation}`, 'Agree test scope, guardrails and next steps']
  }
}

async function aiBrief(account) {
  if (!openAIKey) return fallbackBrief(account)
  const schema = {
    type: 'object', additionalProperties: false,
    required: ['whatChanged', 'whyItMatters', 'whyNow', 'whatToDo', 'accountBrief', 'linkedin', 'agenda'],
    properties: {
      whatChanged: { type: 'string' }, whyItMatters: { type: 'string' }, whyNow: { type: 'string' }, whatToDo: { type: 'string' },
      accountBrief: { type: 'string' }, linkedin: { type: 'string' }, agenda: { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 5 }
    }
  }
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { authorization: `Bearer ${openAIKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      model: openAIModel,
      input: [{ role: 'system', content: 'You are an agency expansion analyst. Use only supplied evidence. Be concise, commercially specific, and never invent facts.' }, { role: 'user', content: JSON.stringify(account) }],
      text: { format: { type: 'json_schema', name: 'expansion_brief', strict: true, schema } }
    })
  })
  const result = await response.json()
  if (!response.ok) return { ...fallbackBrief(account), mode: 'grounded-fallback', providerError: 'OpenAI was unavailable; no generated claims were used.' }
  return { mode: 'openai', ...JSON.parse(result.output_text) }
}

async function api(req, res, url) {
  if (req.method === 'GET' && url.pathname === '/api/status') {
    let unifyStatus = unifyKey ? 'configured' : 'not_configured'
    let objectCount = null
    if (unifyKey) {
      try {
        const result = await unify('/data/v1/objects')
        unifyStatus = 'connected'
        objectCount = result.data?.length ?? 0
      } catch { unifyStatus = 'error' }
    }
    return json(res, 200, {
      mode: unifyStatus === 'connected' ? 'live' : 'demo',
      unify: { status: unifyStatus, objectCount, role: 'records, tasks and GTM execution' },
      openai: { status: openAIKey ? 'configured' : 'fallback', model: openAIKey ? openAIModel : null },
      mcp: { status: 'external', note: 'Unify Agent enrichment runs through an authenticated MCP client, then results are ingested here.' }
    })
  }

  if (req.method === 'GET' && url.pathname === '/api/signals') {
    const fixture = JSON.parse(await readFile(join(root, 'demo/unify-signals.json'), 'utf8'))
    return json(res, 200, { ...fixture, mode: 'recorded-demo' })
  }

  if (req.method === 'POST' && url.pathname === '/api/ai/brief') {
    const { account } = await body(req)
    if (!account?.company || !Array.isArray(account.signals)) return json(res, 400, { error: 'A valid account is required' })
    return json(res, 200, await aiBrief(account))
  }

  if (req.method === 'POST' && url.pathname === '/api/unify/accounts/upsert') {
    const { account, confirmed } = await body(req)
    if (!confirmed) return json(res, 400, { error: 'Explicit confirmation is required for a Unify write' })
    if (!account?.domain || !account?.company) return json(res, 400, { error: 'Company and domain are required' })
    const result = await unify('/data/v1/objects/company/records/upsert?validation_mode=ignore_invalid', {
      method: 'POST',
      body: JSON.stringify({ match: { domain: account.domain }, create_or_update_if_empty: { domain: account.domain, name: account.company } })
    })
    return json(res, 200, result)
  }

  if (req.method === 'POST' && url.pathname === '/api/unify/tasks') {
    const { personId, note, dueAt, confirmed } = await body(req)
    if (!confirmed) return json(res, 400, { error: 'Explicit confirmation is required for a Unify write' })
    if (!personId) return json(res, 400, { error: 'A real Unify person ID is required. Enrich or match the contact first.' })
    const result = await unify('/tasks/v1/tasks', { method: 'POST', body: JSON.stringify({ type: 'ACTION_ITEM', person_id: personId, priority: 'HIGH', due_at: dueAt || null, note_content: note }) })
    return json(res, 201, result)
  }

  return json(res, 404, { error: 'API route not found' })
}

async function serve(req, res, url) {
  const rawPath = url.pathname === '/' ? '/index.html' : url.pathname
  const safePath = normalize(rawPath).replace(/^(\.\.[/\\])+/, '')
  const path = join(root, safePath)
  if (!path.startsWith(root)) return json(res, 403, { error: 'Forbidden' })
  try {
    const info = await stat(path)
    if (!info.isFile()) throw new Error('Not a file')
    const data = await readFile(path)
    res.writeHead(200, { 'content-type': types[extname(path)] || 'application/octet-stream' })
    res.end(data)
  } catch { json(res, 404, { error: 'Not found' }) }
}

createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url)
    return await serve(req, res, url)
  } catch (error) {
    console.error(error)
    json(res, error.status || 500, { error: error.message, details: error.details })
  }
}).listen(port, () => console.log(`Agency Growth Signals: http://localhost:${port}`))
