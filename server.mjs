import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { accounts } from './src/data.js'

const root = fileURLToPath(new URL('.', import.meta.url))
const port = Number(process.env.PORT || 8000)
// External APIs are opt-in so inherited shell credentials can never create charges.
const externalApisEnabled = process.env.ENABLE_EXTERNAL_APIS === 'true'
const unifyKey = externalApisEnabled ? process.env.UNIFY_API_KEY : undefined
const unifyMcpKey = externalApisEnabled ? (process.env.UNIFY_MCP_API_KEY || unifyKey) : undefined
const openAIKey = externalApisEnabled ? process.env.OPENAI_API_KEY : undefined
const openAIModel = process.env.OPENAI_MODEL || 'gpt-5-mini'
const plays = [
  { id: 'play-1', accountId: 2, name: 'DACH market-entry review', status: 'activated', owner: 'Theo Martin', estimatedValue: 56000 },
  { id: 'play-2', accountId: 3, name: 'Lifecycle pilot', status: 'meeting_booked', owner: 'Maya Chen', estimatedValue: 42000 },
  { id: 'play-3', accountId: 4, name: 'ABM pilot', status: 'proposal_sent', owner: 'Ravi Patel', estimatedValue: 35000 },
  { id: 'play-4', accountId: 5, name: 'Creative refresh', status: 'activated', owner: 'Theo Martin', estimatedValue: 28000 }
]
const outcomes = [
  { opportunityId: 'opp-2', accountId: 2, playLaunched: true, meetingBooked: true, proposalSent: false, dealWon: false, revenue: 0 },
  { opportunityId: 'opp-3', accountId: 3, playLaunched: true, meetingBooked: true, proposalSent: true, dealWon: false, revenue: 0 },
  { opportunityId: 'opp-4', accountId: 4, playLaunched: true, meetingBooked: false, proposalSent: true, dealWon: false, revenue: 0 }
]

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

function decodeMcpResponse(text) {
  const dataLines = text.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5).trim())
  const raw = dataLines.at(-1) || text
  return JSON.parse(raw)
}

function unwrapMcpTool(response) {
  if (response.error) throw Object.assign(new Error(response.error.message || 'Unify MCP error'), { status: 502 })
  const result = response.result || {}
  if (result.isError) throw Object.assign(new Error(result.content?.map(item => item.text).filter(Boolean).join('\n') || 'Unify tool failed'), { status: 502 })
  if (result.structuredContent) return result.structuredContent
  const text = result.content?.find(item => item.type === 'text')?.text
  if (!text) return result
  try { return JSON.parse(text) } catch { return { text } }
}

async function mcpRequest(payload, sessionId) {
  if (!unifyMcpKey) throw Object.assign(new Error('UNIFY_MCP_API_KEY is not configured'), { status: 503 })
  const response = await fetch('https://mcp.unifygtm.com/mcp', {
    method: 'POST',
    headers: { 'x-api-key': unifyMcpKey, 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(sessionId ? { 'mcp-session-id': sessionId } : {}) },
    body: JSON.stringify(payload)
  })
  const text = await response.text()
  if (!response.ok) throw Object.assign(new Error(`Unify MCP returned ${response.status}: ${text.slice(0, 300)}`), { status: response.status })
  return { data: text ? decodeMcpResponse(text) : {}, sessionId: response.headers.get('mcp-session-id') || sessionId }
}

async function mcpTool(name, args) {
  const initialized = await mcpRequest({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'agency-growth-signals', version: '1.0.0' } } })
  await mcpRequest({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }, initialized.sessionId)
  const called = await mcpRequest({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name, arguments: args } }, initialized.sessionId)
  return unwrapMcpTool(called.data)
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
    instagram: `${account.company} is entering its next growth chapter. Stronger campaign performance and fresh business momentum create an opportunity to ${account.recommendation.toLowerCase()}.`,
    twitter: `${account.company}: campaign momentum + fresh growth signals = a timely opportunity to ${account.recommendation.toLowerCase()}.`,
    agenda: ['Review recent business changes', 'Validate campaign performance and capacity', `Discuss: ${account.recommendation}`, 'Agree test scope, guardrails and next steps']
  }
}

async function aiBrief(account) {
  if (!openAIKey) return fallbackBrief(account)
  const schema = {
    type: 'object', additionalProperties: false,
    required: ['whatChanged', 'whyItMatters', 'whyNow', 'whatToDo', 'accountBrief', 'linkedin', 'instagram', 'twitter', 'agenda'],
    properties: {
      whatChanged: { type: 'string' }, whyItMatters: { type: 'string' }, whyNow: { type: 'string' }, whatToDo: { type: 'string' },
      accountBrief: { type: 'string' }, linkedin: { type: 'string' }, instagram: { type: 'string' }, twitter: { type: 'string' }, agenda: { type: 'array', items: { type: 'string' }, minItems: 3, maxItems: 5 }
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

function createDemoAccount(input, id = Math.max(...accounts.map(account => account.id)) + 1) {
  const company = String(input.company || input.company_name || '').trim()
  const domain = String(input.domain || '').trim().toLowerCase()
  const spendGrowth = Number(input.spend_growth ?? input.spendGrowth ?? 12)
  const roas = Number(input.roas ?? 3.4)
  const conversionGrowth = Number(input.conversion_growth ?? input.conversionGrowth ?? 15)
  const externalSignal = String(input.external_signal || input.externalSignal || 'Growth hiring detected')
  const score = Math.max(35, Math.min(95, Math.round(42 + Math.min(spendGrowth, 30) * .5 + Math.min(roas, 6) * 4 + Math.min(conversionGrowth, 30) * .35)))
  const contactName = String(input.contact_name || input.contactName || 'Alex Morgan')
  return {
    id, company, domain, initials: company.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(), color: '#b8ddff',
    industry: String(input.industry || 'B2B SaaS'), owner: String(input.owner || 'Maya Chen'), score,
    confidence: score >= 80 ? 'High' : score >= 65 ? 'Medium' : 'Low', value: `€${Number(input.estimated_value_k || input.estimatedValueK || 36)}K`, status: score >= 80 ? 'Ready' : score >= 65 ? 'Review' : 'Monitoring',
    recommendation: String(input.recommendation || 'Increase paid media scope'), action: 'Review the evidence and propose a controlled 60-day expansion test.',
    signals: [
      { type: 'spend', label: `Ad spend up ${spendGrowth}%`, detail: 'Imported first-party performance data', points: Math.min(20, Math.max(5, Math.round(spendGrowth * .6))), icon: '€' },
      { type: 'performance', label: `ROAS at ${roas}×`, detail: `Conversions up ${conversionGrowth}%`, points: Math.min(30, Math.max(10, Math.round(roas * 6))), icon: '↗' },
      { type: 'hiring', label: externalSignal, detail: 'Assumed demo external evidence', points: 15, icon: '+' }
    ],
    contact: { name: contactName, title: String(input.contact_title || input.contactTitle || 'Head of Growth'), email: String(input.contact_email || input.contactEmail || `alex@${domain}`) },
    subject: `A growth idea for ${company}`,
    message: `Hi ${contactName.split(' ')[0]},\n\nWe reviewed ${company}’s recent campaign momentum and see a focused opportunity to expand marketing scope.\n\nWould a short strategy review next week be useful?\n\nBest,\n${String(input.owner || 'Maya').split(' ')[0]}`
  }
}

function demoChat(prompt) {
  const query = prompt.toLowerCase()
  const top = [...accounts].sort((a, b) => b.score - a.score).slice(0, 5)
  if (/top|highest|best|priority/.test(query)) return `The five highest-priority expansion accounts are ${top.map(a => `${a.company} (${a.score}/100, ${a.value})`).join(', ')}. Acme ranks first because strong campaign performance coincides with funding, leadership, and market-expansion evidence.`
  if (/acme|why now|explain/.test(query)) return `Acme scores 94/100. Ad spend rose 34% while ROAS improved 23%. At the same time, assumed external evidence shows a €12M funding round, a new CMO, and France expansion. Recommended action: expand paid media and launch a controlled France campaign.`
  if (/fund|hiring|signal/.test(query)) return `${accounts.filter(a => a.signals.some(s => /funding|hiring|leadership/.includes(s.type))).length} demo accounts currently contain a funding, hiring, or leadership signal. Use “Sync Unify signals” to refresh the visible evidence batch.`
  if (/email|linkedin|message|outreach/.test(query)) return `Open an account and choose “View content.” The editable studio includes Email, LinkedIn, Meeting agenda, Account brief, Instagram, and X/Twitter. Nothing is sent automatically.`
  return `I can help rank opportunities, explain an account score, summarize signals, or prepare expansion content. This is the portfolio demo assistant; connect UNIFY_MCP_API_KEY to route queries to the real Unify Agent.`
}

export async function apiHandler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  try {
    return await api(req, res, url)
  } catch (error) {
    console.error(error)
    return json(res, error.status || 500, { error: error.message, details: error.details })
  }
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
      externalApis: externalApisEnabled ? 'enabled' : 'disabled',
      unify: { status: unifyStatus, objectCount, role: 'records, tasks and GTM execution' },
      openai: { status: openAIKey ? 'configured' : 'fallback', model: openAIKey ? openAIModel : null },
      mcp: {
        status: unifyMcpKey ? 'configured' : 'demo',
        note: unifyMcpKey
          ? 'Chat queries can start authenticated Unify Agent runs.'
          : externalApisEnabled
            ? 'Set UNIFY_MCP_API_KEY to route chat queries to the Unify Agent.'
            : 'External APIs are disabled; chat uses the zero-cost portfolio demo.'
      }
    })
  }

  if (req.method === 'POST' && url.pathname === '/api/chat') {
    const { prompt } = await body(req)
    if (!String(prompt || '').trim()) return json(res, 400, { error: 'A message is required' })
    if (!unifyMcpKey) return json(res, 200, { mode: 'demo', status: 'READY', answer: demoChat(String(prompt)) })
    const guardedPrompt = `${String(prompt).trim()}\n\nSafety: This is a read-only user query from Agency Growth Signals. Do not send outreach, enroll anyone, create or update CRM records, create tasks, spend paid enrichment credits, or launch a Play. Return a concise inline answer unless the user explicitly asks for a table.`
    const run = await mcpTool('run_agent', { prompt: guardedPrompt })
    return json(res, 202, { mode: 'unify', status: 'PENDING', ...run })
  }

  const chatMatch = url.pathname.match(/^\/api\/chat\/([0-9a-f-]+)$/i)
  if (req.method === 'GET' && chatMatch) {
    if (!unifyMcpKey) return json(res, 404, { error: 'No live Unify run exists in demo mode' })
    const runId = chatMatch[1]
    const polled = await mcpTool('poll_agent', { runId })
    if (polled.status === 'READY' || polled.status === 'ERROR') {
      const result = await mcpTool('read_agent_results', { runId })
      return json(res, 200, { mode: 'unify', runId, ...result, answer: result.finalAnswer || result.errorMessage })
    }
    return json(res, 200, { mode: 'unify', runId, ...polled })
  }

  const chatAnswerMatch = url.pathname.match(/^\/api\/chat\/([0-9a-f-]+)\/answer$/i)
  if (req.method === 'POST' && chatAnswerMatch) {
    if (!unifyMcpKey) return json(res, 404, { error: 'No live Unify run exists in demo mode' })
    const { answers } = await body(req)
    if (!Array.isArray(answers) || !answers.length) return json(res, 400, { error: 'Clarification answers are required' })
    const resumed = await mcpTool('answer_question', { runId: chatAnswerMatch[1], answers })
    return json(res, 202, { mode: 'unify', status: 'PENDING', ...resumed })
  }

  if (req.method === 'GET' && url.pathname === '/api/signals') {
    const enriched = accounts.slice(0, 10).map(account => ({
      accountId: account.id, domain: account.domain, company: account.company,
      signals: account.signals.filter(signal => !['performance', 'spend'].includes(signal.type)).map(signal => ({ ...signal, confidence: .9, detectedDaysAgo: 3 + (account.id % 18) }))
    }))
    return json(res, 200, { provider: 'unify', mode: unifyKey ? 'api-connected-demo-enrichment' : 'recorded-demo', syncedAt: new Date().toISOString(), accounts: enriched, summary: { matchedAccounts: enriched.length, signalsFound: enriched.reduce((sum, item) => sum + item.signals.length, 0) } })
  }

  if (req.method === 'GET' && url.pathname === '/api/accounts') {
    const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit') || 100)))
    const offset = Math.max(0, Number(url.searchParams.get('offset') || 0))
    const rows = accounts.slice(offset, offset + limit).map(({ message, subject, ...account }) => account)
    return json(res, 200, { data: rows, total: accounts.length, limit, offset })
  }

  if (req.method === 'POST' && url.pathname === '/api/accounts') {
    const input = await body(req)
    if (!input.company || !input.domain) return json(res, 400, { error: 'Company and domain are required' })
    const existing = accounts.find(account => account.domain === String(input.domain).toLowerCase())
    if (existing) return json(res, 409, { error: 'An account with this domain already exists', data: existing })
    const account = createDemoAccount(input)
    accounts.push(account)
    return json(res, 201, { data: account, storage: 'in-memory-demo' })
  }

  if (req.method === 'POST' && url.pathname === '/api/accounts/import') {
    const { rows = [] } = await body(req)
    if (!Array.isArray(rows) || !rows.length) return json(res, 400, { error: 'At least one CSV row is required' })
    const imported = []
    for (const row of rows.slice(0, 100)) {
      if (!row.company && !row.company_name || !row.domain) continue
      if (accounts.some(account => account.domain === String(row.domain).toLowerCase())) continue
      const account = createDemoAccount(row)
      accounts.push(account); imported.push(account)
    }
    return json(res, 201, { data: imported, imported: imported.length, storage: 'in-memory-demo' })
  }

  if (req.method === 'GET' && url.pathname === '/api/opportunities') {
    const rows = accounts.filter(account => account.score >= 65).sort((a, b) => b.score - a.score).map(account => ({
      id: `opp-${account.id}`, accountId: account.id, company: account.company, score: account.score,
      opportunityType: account.recommendation, estimatedValue: Number(account.value.replace(/[^0-9]/g, '')) * 1000,
      confidence: account.confidence, keySignal: account.signals[0]?.label, status: account.status || (account.score >= 80 ? 'Ready' : 'Review')
    }))
    return json(res, 200, { data: rows, total: rows.length })
  }

  const accountMatch = url.pathname.match(/^\/api\/accounts\/(\d+)$/)
  if (req.method === 'GET' && accountMatch) {
    const account = accounts.find(item => item.id === Number(accountMatch[1]))
    return account ? json(res, 200, { data: account }) : json(res, 404, { error: 'Account not found' })
  }

  const signalMatch = url.pathname.match(/^\/api\/accounts\/(\d+)\/signals$/)
  if (req.method === 'GET' && signalMatch) {
    const account = accounts.find(item => item.id === Number(signalMatch[1]))
    return account ? json(res, 200, { data: account.signals }) : json(res, 404, { error: 'Account not found' })
  }

  const contentMatch = url.pathname.match(/^\/api\/accounts\/(\d+)\/content$/)
  if (req.method === 'GET' && contentMatch) {
    const account = accounts.find(item => item.id === Number(contentMatch[1]))
    return account ? json(res, 200, { data: { email: { subject: account.subject, body: account.message }, ...fallbackBrief(account) } }) : json(res, 404, { error: 'Account not found' })
  }

  if (req.method === 'GET' && url.pathname === '/api/plays') return json(res, 200, { data: plays, total: plays.length })
  if (req.method === 'GET' && url.pathname === '/api/outcomes') return json(res, 200, { data: outcomes, total: outcomes.length })

  if (req.method === 'POST' && url.pathname === '/api/plays') {
    const input = await body(req)
    const account = accounts.find(item => item.id === Number(input.accountId))
    if (!account) return json(res, 404, { error: 'Account not found' })
    if (!input.confirmed) return json(res, 400, { error: 'Explicit human approval is required' })
    const play = { id: `play-${Date.now()}`, accountId: account.id, name: account.recommendation, status: 'activated', owner: account.owner, estimatedValue: Number(account.value.replace(/[^0-9]/g, '')) * 1000, mode: unifyKey ? 'live-ready' : 'demo' }
    plays.unshift(play)
    return json(res, 201, { data: play })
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

function startServer() {
  return createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`)
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url)
    return await serve(req, res, url)
  } catch (error) {
    console.error(error)
    json(res, error.status || 500, { error: error.message, details: error.details })
  }
  }).listen(port, () => console.log(`Agency Growth Signals: http://localhost:${port}`))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer()
