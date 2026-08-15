import { accounts } from './data.js'
import { getIntegrationStatus, syncUnifySignals } from './unify.js'

try {
  const saved = JSON.parse(localStorage.getItem('agency-growth-imported-accounts') || '[]')
  for (const account of saved) if (!accounts.some(existing => existing.domain === account.domain)) {
    account.id = Math.max(...accounts.map(existing => existing.id)) + 1
    accounts.push(account)
  }
} catch { /* Ignore invalid browser-local demo data. */ }

const state = {
  view: 'dashboard', selected: accounts[0], filter: 'all', query: '', modal: null,
  syncing: false, lastSync: '4 min ago', integration: null, aiBriefs: new Map(), aiLoading: false,
  opportunities: [], plays: [], outcomes: [], stagedTasks: [], contentTab: 'email', contentDrafts: new Map(), syncResult: null,
  chatOpen: false, chatLoading: false, chatPending: null, chatMessages: [{ role: 'assistant', text: 'Ask me to rank opportunities, explain an account, or summarize signals.' }]
}

const signalMeta = {
  performance: { category: 'Performance', source: 'Agency data', tone: 'agency' }, spend: { category: 'Spend', source: 'Agency data', tone: 'agency' },
  funding: { category: 'Funding', source: 'Unify', tone: 'unify-source' }, hiring: { category: 'Hiring', source: 'Unify', tone: 'unify-source' },
  leadership: { category: 'Leadership', source: 'Unify', tone: 'unify-source' }, headcount: { category: 'Company growth', source: 'Unify', tone: 'unify-source' },
  tech: { category: 'Technology', source: 'Unify', tone: 'unify-source' }, market: { category: 'Market expansion', source: 'Unify', tone: 'unify-source' }
}

const scoreClass = score => score >= 80 ? 'hot' : score >= 65 ? 'warm' : 'watch'
const euro = value => new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR', notation: 'compact', maximumFractionDigits: 0 }).format(value)
const valueNumber = account => Number(account.value.replace(/[^0-9]/g, '')) * 1000
const highAccounts = () => accounts.filter(a => a.score >= 80)
const opportunityAccounts = () => accounts.filter(a => a.score >= 65).sort((a, b) => b.score - a.score)
const filteredAccounts = () => accounts.filter(a => {
  const matchFilter = state.filter === 'all' || (state.filter === 'hot' && a.score >= 80) || (state.filter === 'warm' && a.score >= 65 && a.score < 80) || (state.filter === 'watch' && a.score < 65)
  return matchFilter && `${a.company} ${a.industry} ${a.owner}`.toLowerCase().includes(state.query.toLowerCase())
})

function sidebar() {
  const links = [
    ['dashboard', '⌁', 'Portfolio dashboard', highAccounts().length], ['accounts', '▦', 'Client accounts', accounts.length],
    ['plays', '▷', 'Plays', state.plays.length], ['tasks', '✓', 'Tasks', state.stagedTasks.length]
  ]
  return `<aside class="sidebar"><div class="brand"><span class="brand-mark">A</span><span>Agency<span class="muted">OS</span></span></div>
    <nav>${links.map(([view, icon, label, count]) => `<button data-view="${view}" class="${state.view === view ? 'active' : ''}"><span>${icon}</span>${label}<b>${count}</b></button>`).join('')}</nav>
    <div class="side-label">WORKSPACE</div><nav>
      <button data-view="sources" class="${state.view === 'sources' ? 'active' : ''}"><span>⌘</span>Signal sources</button>
      <button data-view="model" class="${state.view === 'model' ? 'active' : ''}"><span>⚙</span>Scoring model</button>
    </nav>
    <div class="side-foot"><div class="unify"><span class="pulse ${state.integration?.mode === 'live' ? 'live' : ''}"></span><div><small>${state.integration?.mode === 'live' ? 'LIVE CONNECTION' : 'DEMO CONNECTOR'}</small><strong>Unify GTM</strong></div></div><div class="user"><div class="avatar">MC</div><div><strong>Maya Chen</strong><small>Growth Director</small></div><button>···</button></div></div>
  </aside>`
}

function pageHeader(eyebrow, title, subtitle, actions = '') {
  return `<header><div><div class="eyebrow">${eyebrow} <span class="mode-badge ${state.integration?.mode || 'checking'}">${state.integration?.mode || 'checking'}</span></div><h1>${title}</h1><p>${subtitle}</p></div><div class="header-actions">${actions}</div></header>`
}

function portfolioStats() {
  const pipeline = opportunityAccounts().reduce((sum, account) => sum + valueNumber(account), 0)
  const activated = state.plays.reduce((sum, play) => sum + (play.estimatedValue || 0), 0)
  return `<section class="stats five-stats">
    <div><span>TOTAL ACCOUNTS</span><strong>${accounts.length}</strong><small>All monitored</small></div>
    <div><span>HIGH CONFIDENCE</span><strong>${highAccounts().length}</strong><small>Ready for action</small></div>
    <div><span>EXPANSION PIPELINE</span><strong>${euro(pipeline)}</strong><small>${opportunityAccounts().length} opportunities</small></div>
    <div><span>ACTIVATED PLAYS</span><strong>${euro(activated)}</strong><small>${state.plays.length} active</small></div>
    <div><span>SIGNALS THIS WEEK</span><strong>14</strong><small><b>+6</b> since Monday</small></div>
  </section>`
}

function dashboardPage() {
  const list = filteredAccounts().slice(0, 20)
  const a = state.selected
  return `${pageHeader('EXPANSION INTELLIGENCE', 'Portfolio dashboard', 'See which clients are ready to grow—and understand why in under 10 seconds.', `<button class="ghost" data-view="model">⚙ Scoring model</button><button class="primary ${state.syncing ? 'loading' : ''}" id="scanBtn"><span>✦</span> ${state.syncing ? 'Syncing…' : 'Sync Unify signals'}</button>`)}
    ${portfolioStats()}
    <div class="portfolio-label"><strong>Top opportunities</strong><span>Ranked by expansion score and expected value</span></div>
    <section class="workspace">
      <div class="account-panel"><div class="toolbar"><div class="search">⌕ <input id="search" value="${state.query}" placeholder="Search clients..." /></div><button class="filter-btn">≡ Filter</button></div>
        <div class="tabs">${[['all','All'],['hot','High intent'],['warm','Emerging'],['watch','Monitor']].map(([key,label]) => `<button data-filter="${key}" class="${state.filter === key ? 'active' : ''}">${label}<span>${key === 'all' ? accounts.length : key === 'hot' ? highAccounts().length : key === 'warm' ? accounts.filter(a => a.score >= 65 && a.score < 80).length : accounts.filter(a => a.score < 65).length}</span></button>`).join('')}</div>
        <div class="account-list">${list.map(accountRow).join('') || '<div class="empty">No accounts match your search.</div>'}</div><div class="list-foot">Showing ${list.length} of ${filteredAccounts().length}<span>Updated ${state.lastSync}</span></div>
      </div>${accountDetail(a)}
    </section>`
}

function accountRow(x) {
  return `<button class="account-row ${x.id === state.selected.id ? 'selected' : ''}" data-id="${x.id}"><span class="logo" style="--logo:${x.color}">${x.initials}</span><span class="account-name"><strong>${x.company}</strong><small>${x.recommendation}</small></span><span class="signal-count">${x.signals.length} signals</span><span class="score ${scoreClass(x.score)}">${x.score}</span><span class="chev">›</span></button>`
}

function accountDetail(a) {
  return `<div class="detail-panel"><div class="detail-head"><span class="logo large" style="--logo:${a.color}">${a.initials}</span><div><h2>${a.company}</h2><p>${a.domain} · Owner: ${a.owner}</p></div><span class="status-chip">${a.status || 'Review'}</span></div>
    <div class="opportunity"><div class="ring ${scoreClass(a.score)}" style="--score:${a.score * 3.6}deg"><span><strong>${a.score}</strong><small>/100</small></span></div><div><div class="intent ${scoreClass(a.score)}">${a.score >= 80 ? 'HIGH EXPANSION POTENTIAL' : a.score >= 65 ? 'EMERGING OPPORTUNITY' : 'MONITOR'}</div><h3>${a.recommendation}</h3><p>Potential annual value <strong>${a.value} ARR</strong> · ${a.confidence} confidence</p></div></div>
    <div class="signal-overview"><div><span>${a.signals.filter(s => signalMeta[s.type].tone === 'unify-source').length}</span><small>UNIFY SIGNALS</small></div><div><span>${a.signals.filter(s => signalMeta[s.type].tone === 'agency').length}</span><small>AGENCY SIGNALS</small></div><div><span>+${Math.max(...a.signals.map(s => s.points))}</span><small>TOP IMPACT</small></div></div>
    <div class="section-title"><span>EVIDENCE</span><small>Contribution to score</small></div><div class="score-composition">${a.signals.map(s => `<i class="${signalMeta[s.type].tone}" style="flex:${s.points}"></i>`).join('')}</div><div class="signal-legend"><span><i class="agency"></i> Agency data</span><span><i class="unify-source"></i> Unify evidence</span></div>
    <div class="signals timeline">${a.signals.map(signalRow).join('')}</div>${aiBriefMarkup(a)}
    <div class="recommendation"><div class="rec-title"><span>✦</span><div><small>RECOMMENDED OPPORTUNITY</small><strong>${a.recommendation}</strong></div></div><p>${a.action}</p><div class="contact"><span class="contact-avatar">${a.contact.name.split(' ').map(n => n[0]).join('')}</span><div><small>DECISION-MAKER</small><strong>${a.contact.name}</strong><span>${a.contact.title}</span></div><em>${state.integration?.mode === 'live' ? 'Matched in Unify' : 'Demo contact'}</em></div><div class="rec-actions"><button class="ghost" id="previewBtn">View content</button><button class="primary" id="launchBtn">${state.plays.some(p => p.accountId === a.id) ? '✓ Play activated' : 'Approve & launch Play →'}</button></div></div>
  </div>`
}

function signalRow(s) {
  const m = signalMeta[s.type]
  return `<div class="signal"><div class="timeline-node ${m.tone}"><span>${s.icon}</span></div><div class="signal-copy"><div class="signal-tags"><span class="category">${m.category}</span><span class="source ${m.tone}">${m.source}</span></div><strong>${s.label}</strong><small>${s.detail}</small></div><div class="impact"><b>+${s.points}</b><small>impact</small></div></div>`
}

function aiBriefMarkup(account) {
  const brief = state.aiBriefs.get(account.id)
  if (!brief) return `<section class="ai-brief empty-brief"><div><small>AI EXPLANATION</small><strong>Explain this opportunity</strong><span>What changed · why it matters · why now · recommendation</span></div><button id="aiBriefBtn" class="ghost">${state.aiLoading ? 'Generating…' : '✦ Generate'}</button></section>`
  return `<section class="ai-brief"><div class="ai-brief-head"><div><small>AI EXPLANATION</small><strong>Why this opportunity exists</strong></div><span>${brief.mode === 'openai' ? 'OpenAI' : 'Reliable fallback'}</span></div><div class="explanation-grid"><article><small>WHAT CHANGED</small><p>${brief.whatChanged}</p></article><article><small>WHY IT MATTERS</small><p>${brief.whyItMatters}</p></article><article><small>WHY NOW</small><p>${brief.whyNow}</p></article><article><small>RECOMMENDATION</small><p>${brief.whatToDo}</p></article></div><button id="contentBtn" class="text-button">Open full content pack →</button></section>`
}

function accountsPage() {
  return `${pageHeader('BOOK OF BUSINESS', 'Client accounts', `${accounts.length} accounts · seed data plus your browser-local imports.`, '<button class="ghost" id="csvBtn">Import CSV</button><button class="primary" id="addClientBtn">+ Add client</button>')}<section class="table-card"><table><thead><tr><th>Company</th><th>Owner</th><th>Industry</th><th>Score</th><th>Opportunity</th><th>Value</th><th>Status</th></tr></thead><tbody>${accounts.map(a => `<tr data-account="${a.id}"><td><span class="mini-logo" style="--logo:${a.color}">${a.initials}</span><strong>${a.company}</strong></td><td>${a.owner}</td><td>${a.industry}</td><td><span class="score ${scoreClass(a.score)}">${a.score}</span></td><td>${a.recommendation}</td><td>${a.value}</td><td><span class="status-chip">${a.status || 'Review'}</span></td></tr>`).join('')}</tbody></table></section>`
}

function playsPage() {
  return `${pageHeader('GTM ACTIVATION', 'Plays', 'Human-approved expansion actions and their current commercial status.', '<button class="primary" data-account="1">Launch Acme Play →</button>')}<section class="play-grid">${state.plays.map(play => { const a = accounts.find(x => x.id === play.accountId); return `<article><div><span class="logo" style="--logo:${a?.color || '#ddd'}">${a?.initials || '?'}</span><span class="status-chip">${play.status.replace('_',' ')}</span></div><small>${a?.company || 'Account'}</small><h3>${play.name}</h3><p>Owner: ${play.owner}</p><strong>${euro(play.estimatedValue)}</strong><button data-account="${play.accountId}">View opportunity →</button></article>` }).join('') || '<div class="empty-state">No Plays activated yet.</div>'}</section>`
}

function tasksPage() {
  const rows = [...state.stagedTasks, ...state.plays.map(p => ({ company: accounts.find(a => a.id === p.accountId)?.company, owner: p.owner, action: p.name, status: p.status }))]
  return `${pageHeader('REP WORKFLOW', 'Tasks & outcomes', 'Every activation remains visible and measurable.', '')}<section class="table-card"><table><thead><tr><th>Account</th><th>Owner</th><th>Action</th><th>Status</th></tr></thead><tbody>${rows.map(row => `<tr><td><strong>${row.company}</strong></td><td>${row.owner}</td><td>${row.action}</td><td><span class="status-chip">${row.status}</span></td></tr>`).join('')}</tbody></table>${rows.length ? '' : '<div class="empty-state">No tasks yet.</div>'}</section>`
}

function sourcesPage() {
  const s = state.integration || { mode: 'checking', unify: {}, openai: {}, mcp: {} }
  const cards = [
    ['Unify Data & Tasks API', s.unify?.status || 'checking', s.unify?.role || 'Records and activation', s.mode],
    ['Agency performance data', 'demo fixture', 'Spend, ROAS, conversions, CAC', 'agency'],
    ['Unify Agent / MCP', s.mcp?.status || 'external', s.mcp?.note || 'Research and enrichment', 'demo'],
    ['Opportunity AI', s.openai?.status || 'fallback', s.openai?.model || 'Grounded deterministic fallback', s.openai?.status === 'configured' ? 'live' : 'demo']
  ]
  return `${pageHeader('DATA FOUNDATION', 'Signal sources', 'See exactly where every piece of evidence originates.', '<button class="primary" id="scanBtn">Test connections</button>')}<section class="source-grid">${cards.map(([name,status,detail,tone]) => `<article><span class="status-dot ${tone}"></span><div><small>${status}</small><h3>${name}</h3><p>${detail}</p></div></article>`).join('')}</section><section class="architecture-card"><h2>How the product works</h2><div class="architecture-flow"><span>Agency data<small>ROAS · spend · conversions</small></span><b>+</b><span class="purple">Unify evidence<small>Funding · hiring · leadership</small></span><b>→</b><span>AI reasoning<small>Explain and recommend</small></span><b>→</b><span class="dark">Unify Play<small>Task · preview · outcome</small></span></div></section>`
}

function modelPage() {
  const weights = [['Campaign performance',30],['Spend momentum',20],['Funding events',20],['Growth & marketing hiring',15],['Leadership change',10],['Company momentum',5]]
  return `${pageHeader('EXPLAINABILITY', 'Scoring model', 'A transparent rules engine—never a black-box score.', '')}<section class="model-page"><div class="weights">${weights.map(([n,v]) => `<div><span>${n}</span><i><b style="width:${v / 30 * 100}%"></b></i><strong>${v}</strong></div>`).join('')}</div><aside><h3>Thresholds</h3><p><span class="score hot">80+</span> High confidence</p><p><span class="score warm">65+</span> Emerging</p><p><span class="score watch">&lt;65</span> Monitor</p><h3>Required evidence</h3><p>At least one agency performance signal and one independent Unify signal.</p></aside></section>`
}

function page() {
  return ({ dashboard: dashboardPage, accounts: accountsPage, plays: playsPage, tasks: tasksPage, sources: sourcesPage, model: modelPage }[state.view] || dashboardPage)()
}

function render() {
  document.querySelector('#app').innerHTML = `<div class="shell">${sidebar()}<main>${page()}<footer><span><i></i>${state.integration?.mode === 'live' ? 'Unify API connected' : 'Demo fallback active'}</span><span>Last synced ${state.lastSync}</span></footer></main></div><button id="chatToggle" class="chat-toggle">✦ <span>Ask GTM Copilot</span></button>${state.chatOpen ? chatMarkup() : ''}<div id="toast"></div>${state.modal ? modalMarkup() : ''}`
  bindEvents()
}

function escapeHtml(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;')
}

function chatMarkup() {
  const live = state.integration?.mcp?.status === 'configured'
  return `<aside class="chat-panel"><div class="chat-head"><div><small>${live ? 'LIVE UNIFY AGENT' : 'PORTFOLIO DEMO ASSISTANT'}</small><strong>GTM Copilot</strong></div><span class="chat-mode ${live ? 'live' : 'demo'}">${live ? 'Unify MCP' : 'Demo'}</span><button id="chatClose">×</button></div><div class="chat-messages">${state.chatMessages.map(message => `<article class="${message.role}"><span>${message.role === 'assistant' ? '✦' : 'You'}</span><p>${escapeHtml(message.text)}</p>${message.threadLink ? `<a href="${escapeAttr(message.threadLink)}" target="_blank" rel="noreferrer">Open Unify run ↗</a>` : ''}</article>`).join('')}${state.chatLoading ? '<article class="assistant thinking"><span>✦</span><p>Working in Unify…</p></article>' : ''}</div><div class="chat-suggestions"><button data-chat-prompt="What are my top five expansion opportunities?">Top opportunities</button><button data-chat-prompt="Why is Acme a strong opportunity right now?">Explain Acme</button><button data-chat-prompt="Summarize the funding and hiring signals.">Signal summary</button></div><form id="chatForm"><textarea id="chatInput" rows="2" placeholder="Ask about accounts, signals, or next actions…"></textarea><button ${state.chatLoading ? 'disabled' : ''}>Send →</button></form><footer>Read-only by default · no outreach is sent</footer></aside>`
}

function modalMarkup() {
  const a = state.selected
  if (state.modal === 'content') {
    const pack = getContentPack(a)
    const tabs = [['email','Email'],['linkedin','LinkedIn'],['meeting','Meeting agenda'],['account','Account brief'],['instagram','Instagram'],['twitter','X / Twitter']]
    const labels = { email: 'EMAIL BODY', linkedin: 'LINKEDIN MESSAGE', meeting: 'MEETING AGENDA', account: 'ACCOUNT BRIEF', instagram: 'INSTAGRAM CAPTION', twitter: 'X / TWITTER POST' }
    return `<div class="overlay"><div class="modal content-modal"><button class="close">×</button><div class="modal-kicker">EDITABLE CONTENT STUDIO</div><h2>${a.company} expansion pack</h2><div class="content-tabs">${tabs.map(([key,label]) => `<button data-content-tab="${key}" class="${state.contentTab === key ? 'active' : ''}">${label}</button>`).join('')}</div>${state.contentTab === 'email' ? `<label>EMAIL SUBJECT</label><input id="contentSubject" class="content-input" value="${escapeAttr(pack.subject)}">` : ''}<label>${labels[state.contentTab]}</label><textarea id="contentEditor" class="content-editor">${pack[state.contentTab]}</textarea><div class="editor-foot"><span>Changes save for this session</span><span>${pack[state.contentTab].length} characters</span></div><div class="ai-note">✦ Grounded in visible account evidence · Human review required</div><div class="modal-actions"><button class="ghost" id="copyContent">Copy</button><button class="ghost close">Save draft</button><button class="primary" id="modalLaunch">Approve & launch Play</button></div></div></div>`
  }
  if (state.modal === 'csv') return `<div class="overlay"><div class="modal import-modal"><button class="close">×</button><div class="modal-kicker">FIRST-PARTY DATA</div><h2>Import agency clients</h2><p>Paste CSV with campaign metrics. Imported accounts persist in this browser.</p><div class="csv-help"><code>company,domain,industry,owner,roas,spend_growth,conversion_growth,estimated_value_k,external_signal</code></div><textarea id="csvInput" class="csv-editor">company,domain,industry,owner,roas,spend_growth,conversion_growth,estimated_value_k,external_signal
Nova Works,nova-works.example,B2B SaaS,Maya Chen,4.2,28,31,52,New VP Marketing
Terra Foods,terra-foods.example,E-commerce,Theo Martin,3.8,19,24,41,Entering the German market
Atlas Pay,atlas-pay.example,FinTech,Ravi Patel,4.6,34,27,68,Recent Series A funding</textarea><div class="modal-actions"><button class="ghost close">Cancel</button><button class="primary" id="importCsv">Import clients</button></div></div></div>`
  if (state.modal === 'add') return `<div class="overlay"><div class="modal"><button class="close">×</button><div class="modal-kicker">NEW CLIENT</div><h2>Add a monitored account</h2><div class="form-grid"><label>COMPANY<input id="newCompany" placeholder="Example Co"></label><label>DOMAIN<input id="newDomain" placeholder="example.com"></label><label>INDUSTRY<input id="newIndustry" value="B2B SaaS"></label><label>OWNER<input id="newOwner" value="Maya Chen"></label><label>ROAS<input id="newRoas" type="number" step="0.1" value="4.0"></label><label>SPEND GROWTH %<input id="newSpend" type="number" value="20"></label></div><div class="modal-actions"><button class="ghost close">Cancel</button><button class="primary" id="saveClient">Add client</button></div></div></div>`
  if (state.modal === 'sync') return `<div class="overlay"><div class="modal scan-modal"><button class="close">×</button><div class="scan-orbit"><span>✦</span></div><div class="demo-pill">${state.integration?.mode === 'live' ? 'API-CONNECTED DEMO' : 'RECORDED DEMO'}</div><h2>Signal sync complete</h2><p>Matched external evidence to the current account portfolio and refreshed its recency.</p><div class="scan-results"><div><strong>${state.syncResult?.summary?.matchedAccounts || 0}</strong><span>accounts matched</span></div><div><strong>${state.syncResult?.summary?.signalsFound || 0}</strong><span>signals refreshed</span></div><div><strong>${highAccounts().length}</strong><span>high confidence</span></div></div><small class="connector-note">${state.integration?.mode === 'live' ? 'The API key is connected; enrichment evidence is still the deterministic demo batch until an Agent/MCP run is ingested.' : 'No Unify API key is configured, so this uses reliable assumed demo evidence.'}</small><button class="primary close">View refreshed evidence</button></div></div>`
  return ''
}

function escapeAttr(value) { return String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;') }

function getContentPack(account) {
  if (state.contentDrafts.has(account.id)) return state.contentDrafts.get(account.id)
  const brief = state.aiBriefs.get(account.id)
  const firstName = account.contact.name.split(' ')[0]
  const pack = {
    subject: account.subject, email: account.message,
    linkedin: brief?.linkedin || `Hi ${firstName} — ${account.company}’s campaign momentum and recent business signals suggest a timely opportunity to ${account.recommendation.toLowerCase()}. Open to a short strategy review?`,
    meeting: (brief?.agenda || ['Review the business change and external signals', 'Validate performance and capacity to scale', `Discuss: ${account.recommendation}`, 'Agree a test scope and next steps']).map((item, index) => `${index + 1}. ${item}`).join('\n'),
    account: brief?.accountBrief || `${account.company} is a ${account.confidence.toLowerCase()}-confidence expansion opportunity scoring ${account.score}/100. ${account.signals.length} independent signals support ${account.recommendation.toLowerCase()}.`,
    instagram: brief?.instagram || `${account.company} is entering its next growth chapter. Stronger campaign performance and fresh business momentum create an opportunity to ${account.recommendation.toLowerCase()}. #GrowthMarketing #AgencyGrowth`,
    twitter: brief?.twitter || `${account.company}: campaign momentum + fresh growth signals = a timely opportunity to ${account.recommendation.toLowerCase()}.`
  }
  state.contentDrafts.set(account.id, pack); return pack
}

function toast(message) {
  const el = document.querySelector('#toast'); if (!el) return
  el.textContent = message; el.className = 'show'; setTimeout(() => el.className = '', 2600)
}

async function pollChatRun(runId, threadLink) {
  for (let attempt = 0; attempt < 45; attempt++) {
    await new Promise(resolve => setTimeout(resolve, attempt < 5 ? 3000 : 6000))
    const response = await fetch(`/api/chat/${runId}`)
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || 'Unify run failed')
    if (result.status === 'READY' || result.status === 'ERROR') return { ...result, threadLink: result.threadLink || threadLink }
    if (result.status === 'CLARIFICATION_NEEDED') {
      const questions = result.questions || []
      const formatted = questions.map((item, index) => `${index + 1}. ${item.question}${item.options?.length ? `\nOptions: ${item.options.map(option => typeof option === 'string' ? option : option.label).join(', ')}` : ''}`).join('\n\n')
      return { answer: `${formatted || 'Unify needs more detail.'}\n\nReply with your answer${questions.length > 1 ? 's in order, separated by |' : ''}.`, threadLink, clarification: { runId, questions } }
    }
  }
  return { answer: 'The Unify run is still working. Open the run link to follow its progress.', threadLink }
}

async function sendChat(prompt) {
  if (!prompt.trim() || state.chatLoading) return
  state.chatMessages.push({ role: 'user', text: prompt.trim() }); state.chatLoading = true; render()
  try {
    const pending = state.chatPending
    const endpoint = pending ? `/api/chat/${pending.runId}/answer` : '/api/chat'
    const segments = prompt.split('|').map(value => value.trim()).filter(Boolean)
    const payload = pending ? { answers: pending.questions.map((item, index) => ({ question: item.question, answer: segments[index] || prompt.trim() })) } : { prompt }
    state.chatPending = null
    const response = await fetch(endpoint, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload) })
    let result = await response.json(); if (!response.ok) throw new Error(result.error || 'Chat failed')
    if (result.status === 'PENDING' && result.runId) {
      if (result.threadLink) { state.chatMessages.push({ role: 'assistant', text: 'The Unify run is underway. I’ll post the result here when it is ready.', threadLink: result.threadLink }); render() }
      result = await pollChatRun(result.runId, result.threadLink)
    }
    state.chatMessages.push({ role: 'assistant', text: result.answer || result.finalAnswer || 'The run completed without a text response.', threadLink: result.threadLink })
    if (result.clarification) state.chatPending = result.clarification
  } catch (error) { state.chatMessages.push({ role: 'assistant', text: `I could not complete that query: ${error.message}` }) }
  finally { state.chatLoading = false; render(); requestAnimationFrame(() => document.querySelector('.chat-messages')?.scrollTo(0, 99999)) }
}

function parseCsv(text) {
  const lines = text.trim().split(/\r?\n/).filter(Boolean)
  if (lines.length < 2) return []
  const parseLine = line => {
    const cells = []; let cell = ''; let quoted = false
    for (let i = 0; i < line.length; i++) {
      const char = line[i]
      if (char === '"' && line[i + 1] === '"') { cell += '"'; i++ }
      else if (char === '"') quoted = !quoted
      else if (char === ',' && !quoted) { cells.push(cell.trim()); cell = '' }
      else cell += char
    }
    cells.push(cell.trim()); return cells
  }
  const headers = parseLine(lines[0]).map(header => header.toLowerCase().replaceAll(' ', '_'))
  return lines.slice(1).map(line => Object.fromEntries(headers.map((header, index) => [header, parseLine(line)[index] || '']))).filter(row => row.company && row.domain)
}

function saveImportedAccounts(imported) {
  const existing = JSON.parse(localStorage.getItem('agency-growth-imported-accounts') || '[]')
  const merged = [...existing]
  for (const account of imported) if (!merged.some(item => item.domain === account.domain)) merged.push(account)
  localStorage.setItem('agency-growth-imported-accounts', JSON.stringify(merged))
}

async function importClients(rows) {
  const response = await fetch('/api/accounts/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rows }) })
  const result = await response.json(); if (!response.ok) throw new Error(result.error)
  for (const account of result.data) if (!accounts.some(existing => existing.domain === account.domain)) {
    account.id = Math.max(...accounts.map(existing => existing.id)) + 1
    accounts.push(account)
  }
  saveImportedAccounts(result.data)
  state.modal = null; state.view = 'accounts'; render(); toast(`${result.imported} clients imported`)
}

async function launchPlay() {
  if (state.plays.some(play => play.accountId === state.selected.id)) return toast('This Play is already active')
  try {
    const response = await fetch('/api/plays', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accountId: state.selected.id, confirmed: true }) })
    const result = await response.json(); if (!response.ok) throw new Error(result.error)
    state.plays.unshift(result.data); state.stagedTasks.unshift({ company: state.selected.company, owner: state.selected.owner, action: state.selected.recommendation, status: state.integration?.mode === 'live' ? 'approved' : 'demo staged' })
    state.modal = null; render(); toast(`${state.selected.company} Play activated`)
  } catch (error) { toast(error.message) }
}

function bindEvents() {
  document.querySelector('#chatToggle')?.addEventListener('click', () => { state.chatOpen = !state.chatOpen; render() })
  document.querySelector('#chatClose')?.addEventListener('click', () => { state.chatOpen = false; render() })
  document.querySelector('#chatForm')?.addEventListener('submit', event => { event.preventDefault(); sendChat(document.querySelector('#chatInput').value) })
  document.querySelector('#chatInput')?.addEventListener('keydown', event => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); sendChat(event.target.value) } })
  document.querySelectorAll('[data-chat-prompt]').forEach(el => el.onclick = () => sendChat(el.dataset.chatPrompt))
  document.querySelectorAll('[data-view]').forEach(el => el.onclick = () => { state.view = el.dataset.view; render() })
  document.querySelectorAll('[data-id]').forEach(el => el.onclick = () => { state.selected = accounts.find(a => a.id === +el.dataset.id); render() })
  document.querySelectorAll('[data-account]').forEach(el => el.onclick = () => { state.selected = accounts.find(a => a.id === +el.dataset.account); state.view = 'dashboard'; render() })
  document.querySelectorAll('[data-filter]').forEach(el => el.onclick = () => { state.filter = el.dataset.filter; render() })
  document.querySelector('#search')?.addEventListener('input', e => { state.query = e.target.value; render(); document.querySelector('#search')?.focus() })
  document.querySelector('#previewBtn')?.addEventListener('click', () => { state.modal = 'content'; render() })
  document.querySelector('#contentBtn')?.addEventListener('click', () => { state.modal = 'content'; render() })
  document.querySelector('#csvBtn')?.addEventListener('click', () => { state.modal = 'csv'; render() })
  document.querySelector('#addClientBtn')?.addEventListener('click', () => { state.modal = 'add'; render() })
  document.querySelectorAll('[data-content-tab]').forEach(el => el.onclick = () => { state.contentTab = el.dataset.contentTab; render() })
  document.querySelector('#contentEditor')?.addEventListener('input', event => { const pack = getContentPack(state.selected); pack[state.contentTab] = event.target.value })
  document.querySelector('#contentSubject')?.addEventListener('input', event => { getContentPack(state.selected).subject = event.target.value })
  document.querySelector('#copyContent')?.addEventListener('click', async () => { await navigator.clipboard?.writeText(getContentPack(state.selected)[state.contentTab]); toast('Content copied') })
  document.querySelector('#importCsv')?.addEventListener('click', async () => { try { await importClients(parseCsv(document.querySelector('#csvInput').value)) } catch (error) { toast(error.message) } })
  document.querySelector('#saveClient')?.addEventListener('click', async () => {
    const row = { company: document.querySelector('#newCompany').value, domain: document.querySelector('#newDomain').value, industry: document.querySelector('#newIndustry').value, owner: document.querySelector('#newOwner').value, roas: document.querySelector('#newRoas').value, spend_growth: document.querySelector('#newSpend').value }
    try { await importClients([row]) } catch (error) { toast(error.message) }
  })
  document.querySelector('#launchBtn')?.addEventListener('click', launchPlay)
  document.querySelector('#modalLaunch')?.addEventListener('click', launchPlay)
  document.querySelector('#aiBriefBtn')?.addEventListener('click', async () => {
    state.aiLoading = true; render()
    try { const r = await fetch('/api/ai/brief', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ account: state.selected }) }); const result = await r.json(); if (!r.ok) throw new Error(result.error); state.aiBriefs.set(state.selected.id, result) }
    catch (error) { toast(error.message) } finally { state.aiLoading = false; render() }
  })
  document.querySelector('#scanBtn')?.addEventListener('click', async () => {
    state.syncing = true; render()
    try {
      const result = await syncUnifySignals(); state.syncResult = result
      for (const enriched of result.accounts || []) {
        const account = accounts.find(item => item.id === enriched.accountId || item.domain === enriched.domain)
        if (!account) continue
        for (const incoming of enriched.signals || []) {
          const existing = account.signals.find(signal => signal.type === incoming.type && signal.label === incoming.label)
          if (existing) existing.detail = `${existing.detail.replace(/ · synced.*$/, '')} · synced just now`
          else account.signals.push({ ...incoming, points: incoming.points || 10, icon: incoming.icon || '◆', detail: `${incoming.detail || 'External evidence'} · synced just now` })
        }
      }
      state.lastSync = 'just now'; state.modal = 'sync'
    } catch (e) { toast(e.message) } finally { state.syncing = false; render() }
  })
  document.querySelectorAll('.close').forEach(el => el.onclick = () => { state.modal = null; render() })
  document.querySelector('.overlay')?.addEventListener('click', e => { if (e.target.classList.contains('overlay')) { state.modal = null; render() } })
}

async function load() {
  render()
  try {
    const [integration, opportunities, plays, outcomes] = await Promise.all(['/api/status','/api/opportunities','/api/plays','/api/outcomes'].map(path => fetch(path).then(r => r.json())))
    state.integration = integration; state.opportunities = opportunities.data || []; state.plays = plays.data || []; state.outcomes = outcomes.data || []
  } catch { state.integration = { mode: 'demo' } }
  render()
}

load()
