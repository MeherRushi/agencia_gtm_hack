import { accounts } from './data.js'
import { getIntegrationStatus, syncUnifySignals } from './unify.js'

const state = { selected: accounts[0], filter: 'all', query: '', approved: new Set(), modal: null, syncing: false, lastSync: '4 min ago', integration: null, aiBriefs: new Map(), aiLoading: false }

const signalMeta = {
  performance: { category: 'Performance', source: 'Agency data', tone: 'agency' },
  spend: { category: 'Spend', source: 'Agency data', tone: 'agency' },
  funding: { category: 'Funding', source: 'Unify', tone: 'unify-source' },
  hiring: { category: 'Hiring', source: 'Unify', tone: 'unify-source' },
  leadership: { category: 'Leadership', source: 'Unify', tone: 'unify-source' },
  headcount: { category: 'Company growth', source: 'Unify', tone: 'unify-source' },
  tech: { category: 'Technology', source: 'Unify', tone: 'unify-source' },
  market: { category: 'Market expansion', source: 'Unify', tone: 'unify-source' }
}

const scoreClass = score => score >= 80 ? 'hot' : score >= 65 ? 'warm' : 'watch'
const filteredAccounts = () => accounts.filter(a => {
  const matchesFilter = state.filter === 'all' || (state.filter === 'hot' && a.score >= 80) || (state.filter === 'warm' && a.score >= 65 && a.score < 80) || (state.filter === 'watch' && a.score < 65)
  return matchesFilter && `${a.company} ${a.industry} ${a.owner}`.toLowerCase().includes(state.query.toLowerCase())
})

function render() {
  const list = filteredAccounts()
  const a = state.selected
  document.querySelector('#app').innerHTML = `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand"><span class="brand-mark">A</span><span>Agency<span class="muted">OS</span></span></div>
        <nav>
          <a class="active" href="#" data-nav="growth"><span>⌁</span> Growth signals <b>${accounts.filter(x => x.score >= 65).length}</b></a>
          <a href="#" data-nav="accounts"><span>▦</span> Client accounts</a>
          <a href="#" data-nav="plays"><span>▷</span> Plays</a>
          <a href="#" data-nav="tasks"><span>✓</span> Tasks <i>${state.approved.size}</i></a>
        </nav>
        <div class="side-label">WORKSPACE</div>
        <nav>
          <a href="#" data-nav="sources"><span>⌘</span> Signal sources</a>
          <a href="#" data-nav="model"><span>⚙</span> Scoring model</a>
        </nav>
        <div class="side-foot">
          <div class="unify"><span class="pulse ${state.integration?.mode === 'live' ? 'live' : ''}"></span><div><small>${state.integration?.mode === 'live' ? 'LIVE CONNECTION' : 'DEMO CONNECTOR'}</small><strong>Unify signals</strong></div></div>
          <div class="user"><div class="avatar">MC</div><div><strong>Maya Chen</strong><small>Growth Director</small></div><button>···</button></div>
        </div>
      </aside>
      <main>
        <header>
          <div><div class="eyebrow">CLIENT INTELLIGENCE <span class="mode-badge ${state.integration?.mode || 'checking'}">${state.integration?.mode || 'checking'}</span></div><h1>Growth signals</h1><p>Know which clients are ready to grow—and why now.</p></div>
          <div class="header-actions"><button class="ghost" id="modelBtn">⚙ Scoring model</button><button class="primary ${state.syncing ? 'loading' : ''}" id="scanBtn"><span>✦</span> ${state.syncing ? 'Syncing signals…' : 'Sync Unify signals'}</button></div>
        </header>
        <section class="stats">
          <div><span>EXPANSION PIPELINE</span><strong>€245K</strong><small><b>↑ 18%</b> vs last month</small></div>
          <div><span>HIGH-INTENT ACCOUNTS</span><strong>${accounts.filter(x => x.score >= 80).length}</strong><small>Ready for action</small></div>
          <div><span>SIGNALS THIS WEEK</span><strong>14</strong><small><b>+6</b> new since Monday</small></div>
          <div><span>OPEN TASKS</span><strong>${5 + state.approved.size}</strong><small>${state.approved.size} created today</small></div>
        </section>
        <section class="workspace">
          <div class="account-panel">
            <div class="toolbar">
              <div class="search">⌕ <input id="search" value="${state.query}" placeholder="Search clients..." /></div>
              <button class="filter-btn">≡ Filter</button>
            </div>
            <div class="tabs">
              ${[['all','All accounts'],['hot','High intent'],['warm','Emerging'],['watch','Monitor']].map(([key,label]) => `<button data-filter="${key}" class="${state.filter === key ? 'active' : ''}">${label}<span>${key === 'all' ? accounts.length : key === 'hot' ? 2 : key === 'warm' ? 2 : 1}</span></button>`).join('')}
            </div>
            <div class="account-list">
              ${list.map(x => `
                <button class="account-row ${x.id === a.id ? 'selected' : ''}" data-id="${x.id}">
                  <span class="logo" style="--logo:${x.color}">${x.initials}</span>
                  <span class="account-name"><strong>${x.company}</strong><small>${x.industry}</small></span>
                  <span class="signal-count">${x.signals.length} signals</span>
                  <span class="score ${scoreClass(x.score)}">${x.score}</span>
                  <span class="chev">›</span>
                </button>`).join('') || '<div class="empty">No accounts match your search.</div>'}
            </div>
            <div class="list-foot">Showing ${list.length} of ${accounts.length} client accounts <span>Updated 4 min ago</span></div>
          </div>
          <div class="detail-panel">
            <div class="detail-head">
              <span class="logo large" style="--logo:${a.color}">${a.initials}</span>
              <div><h2>${a.company}</h2><p>${a.domain} · Account owner: ${a.owner}</p></div>
              <button class="more">•••</button>
            </div>
            <div class="opportunity">
              <div class="ring ${scoreClass(a.score)}" style="--score:${a.score * 3.6}deg"><span><strong>${a.score}</strong><small>/100</small></span></div>
              <div><div class="intent ${scoreClass(a.score)}">${a.score >= 80 ? 'HIGH EXPANSION INTENT' : a.score >= 65 ? 'EMERGING OPPORTUNITY' : 'MONITOR'}</div><h3>${a.recommendation}</h3><p>Potential annual value <strong>${a.value}</strong> · ${a.confidence} confidence</p></div>
            </div>
            <div class="signal-overview">
              <div><span>${a.signals.filter(s => signalMeta[s.type].tone === 'unify-source').length}</span><small>UNIFY SIGNALS</small></div>
              <div><span>${a.signals.filter(s => signalMeta[s.type].tone === 'agency').length}</span><small>AGENCY SIGNALS</small></div>
              <div><span>+${Math.max(...a.signals.map(s => s.points))}</span><small>TOP IMPACT</small></div>
            </div>
            <div class="section-title"><span>WHY NOW</span><small>Evidence behind the score</small></div>
            <div class="score-composition">${a.signals.map(s => `<i class="${signalMeta[s.type].tone}" style="flex:${s.points}" title="${s.label}: +${s.points}"></i>`).join('')}</div>
            <div class="signal-legend"><span><i class="agency"></i> Agency data</span><span><i class="unify-source"></i> Unify enrichment</span></div>
            <div class="signals timeline">
              ${a.signals.map(s => { const m = signalMeta[s.type]; return `<div class="signal"><div class="timeline-node ${m.tone}"><span>${s.icon}</span></div><div class="signal-copy"><div class="signal-tags"><span class="category">${m.category}</span><span class="source ${m.tone}">${m.source}</span></div><strong>${s.label}</strong><small>${s.detail}</small></div><div class="impact"><b>+${s.points}</b><small>impact</small></div></div>` }).join('')}
            </div>
            ${aiBriefMarkup(a)}
            <div class="recommendation">
              <div class="rec-title"><span>✦</span><div><small>RECOMMENDED PLAY</small><strong>${a.recommendation}</strong></div></div>
              <p>${a.action}</p>
              <div class="contact"><span class="contact-avatar">${a.contact.name.split(' ').map(n => n[0]).join('')}</span><div><small>BEST CONTACT</small><strong>${a.contact.name}</strong><span>${a.contact.title}</span></div><em>${state.integration?.mode === 'live' ? 'Matched in Unify' : 'Demo contact'}</em></div>
              <div class="rec-actions"><button class="ghost" id="previewBtn">Preview outreach</button><button class="primary" id="taskBtn">${state.approved.has(a.id) ? '✓ Task staged' : state.integration?.mode === 'live' ? 'Create Unify task →' : 'Stage demo task →'}</button></div>
            </div>
          </div>
        </section>
        <footer><span><i></i> ${state.integration?.mode === 'live' ? 'Unify API connected' : 'Demo data active · backend ready for Unify key'}</span><span>Last synced ${state.lastSync}</span></footer>
      </main>
    </div>
    <div id="toast"></div>
    ${state.modal ? modalMarkup() : ''}
  `
  bindEvents()
}

function aiBriefMarkup(account) {
  const brief = state.aiBriefs.get(account.id)
  if (!brief) return `<section class="ai-brief empty-brief"><div><small>AI OPPORTUNITY ANALYST</small><strong>Turn evidence into a seller-ready brief</strong><span>Grounded only in the signals above.</span></div><button id="aiBriefBtn" class="ghost">${state.aiLoading ? 'Generating…' : '✦ Generate brief'}</button></section>`
  return `<section class="ai-brief"><div class="ai-brief-head"><div><small>AI OPPORTUNITY ANALYST</small><strong>Why this opportunity exists</strong></div><span>${brief.mode === 'openai' ? 'OpenAI' : 'Grounded fallback'}</span></div><div class="explanation-grid"><article><small>WHAT CHANGED?</small><p>${brief.whatChanged}</p></article><article><small>WHY IT MATTERS</small><p>${brief.whyItMatters}</p></article><article><small>WHY NOW?</small><p>${brief.whyNow}</p></article><article><small>WHAT SHOULD WE DO?</small><p>${brief.whatToDo}</p></article></div><button id="contentBtn" class="text-button">View content pack →</button></section>`
}

function modalMarkup() {
  const a = state.selected
  if (state.modal === 'sources') {
    const status = state.integration || { mode: 'checking', unify: {}, openai: {}, mcp: {} }
    return `<div class="overlay"><div class="modal"><button class="close">×</button><div class="modal-kicker">CONNECTION STATUS</div><h2>Signal sources</h2><div class="source-status"><div><span class="status-dot ${status.mode}"></span><strong>Unify Data & Tasks API</strong><small>${status.unify?.status || 'checking'} · ${status.unify?.role || ''}</small></div><div><span class="status-dot agency"></span><strong>Agency performance data</strong><small>Synthetic fixture · replace with CSV or ad-platform sync</small></div><div><span class="status-dot ${status.openai?.status === 'configured' ? 'live' : 'demo'}"></span><strong>Opportunity reasoning</strong><small>${status.openai?.status || 'checking'}${status.openai?.model ? ` · ${status.openai.model}` : ''}</small></div><div><span class="status-dot demo"></span><strong>Unify Agent / MCP</strong><small>${status.mcp?.note || 'Run enrichment in an authenticated MCP client'}</small></div></div><div class="modal-actions"><button class="primary close">Done</button></div></div></div>`
  }
  if (state.modal === 'content') {
    const brief = state.aiBriefs.get(a.id)
    return `<div class="overlay"><div class="modal content-modal"><button class="close">×</button><div class="modal-kicker">AI CONTENT PACK</div><h2>${a.company}</h2><label>ACCOUNT BRIEF</label><div class="content-block">${brief.accountBrief}</div><label>LINKEDIN MESSAGE</label><div class="content-block">${brief.linkedin}</div><label>MEETING AGENDA</label><ol>${brief.agenda.map(item => `<li>${item}</li>`).join('')}</ol><div class="ai-note">✦ Generated only from visible account evidence · Review required</div><div class="modal-actions"><button class="primary close">Done</button></div></div></div>`
  }
  if (state.modal === 'outreach') return `<div class="overlay"><div class="modal outreach-modal"><button class="close">×</button><div class="modal-kicker">AI-GENERATED OUTREACH</div><h2>Review before sending</h2><div class="to-row"><span>To</span><strong>${a.contact.name}</strong><small>${a.contact.email}</small></div><label>Subject</label><div class="field">${a.subject}</div><label>Message</label><textarea>${a.message}</textarea><div class="ai-note">✦ Drafted from ${a.signals.length} account signals · Human approval required</div><div class="modal-actions"><button class="ghost close">Cancel</button><button class="ghost" id="copyBtn">Copy draft</button><button class="primary" id="approveBtn">Approve & create task</button></div></div></div>`
  if (state.modal === 'model') return `<div class="overlay"><div class="modal model-modal"><button class="close">×</button><div class="modal-kicker">GROWTH SCORE V1.2</div><h2>Transparent by design</h2><p>Every score is a weighted sum of observable signals. No black box.</p><div class="weights">${[['Campaign performance',30],['Spend momentum',20],['Funding events',20],['Growth & marketing hiring',15],['Leadership change',10],['Company momentum',5]].map(([n,v]) => `<div><span>${n}</span><i><b style="width:${v / 30 * 100}%"></b></i><strong>${v}</strong></div>`).join('')}</div><div class="formula">Expansion score = Σ signal strength × recency × confidence</div><div class="modal-actions"><button class="primary close">Got it</button></div></div></div>`
  return `<div class="overlay"><div class="modal scan-modal"><button class="close">×</button><div class="scan-orbit"><span>✦</span></div><div class="demo-pill">DEMO CONNECTOR</div><h2>Unify signal sync complete</h2><p>Matched 5 client domains and enriched them with company, people, hiring, funding and technology signals.</p><div class="sync-flow"><span>5 client accounts</span><b>→</b><span class="unify-step">Unify enrichment</span><b>→</b><span>14 signals</span></div><div class="scan-results"><div><strong>14</strong><span>signals found</span></div><div><strong>2</strong><span>high-intent accounts</span></div><div><strong>€245K</strong><span>pipeline identified</span></div></div><small class="connector-note">Recorded Unify-shaped response for this demo. Live workspace authentication is the next integration step.</small><button class="primary close">View opportunities</button></div></div>`
}

function toast(message) {
  const el = document.querySelector('#toast'); el.textContent = message; el.className = 'show'; setTimeout(() => el.className = '', 2600)
}

function bindEvents() {
  document.querySelectorAll('.account-row').forEach(el => el.onclick = () => { state.selected = accounts.find(a => a.id === +el.dataset.id); render() })
  document.querySelectorAll('[data-filter]').forEach(el => el.onclick = () => { state.filter = el.dataset.filter; render() })
  document.querySelector('#search').oninput = e => { state.query = e.target.value; render(); document.querySelector('#search').focus() }
  document.querySelector('#previewBtn').onclick = () => { state.modal = 'outreach'; render() }
  document.querySelector('#modelBtn').onclick = () => { state.modal = 'model'; render() }
  document.querySelector('#scanBtn').onclick = async () => {
    state.syncing = true
    render()
    try {
      const result = await syncUnifySignals()
      state.lastSync = 'just now'
      state.modal = 'scan'
      console.info('Unify demo sync', result)
    } catch (error) {
      toast(`Signal sync failed: ${error.message}`)
    } finally {
      state.syncing = false
      render()
    }
  }
  document.querySelector('#taskBtn').onclick = () => { state.approved.add(state.selected.id); const live = state.integration?.mode === 'live'; render(); toast(live ? 'Task needs a matched Unify person ID before creation' : `Demo task staged for ${state.selected.owner}`) }
  document.querySelector('#aiBriefBtn')?.addEventListener('click', async () => {
    state.aiLoading = true; render()
    try {
      const response = await fetch('/api/ai/brief', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ account: state.selected }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error || 'AI brief failed')
      state.aiBriefs.set(state.selected.id, result)
    } catch (error) { toast(error.message) }
    finally { state.aiLoading = false; render() }
  })
  document.querySelector('#contentBtn')?.addEventListener('click', () => { state.modal = 'content'; render() })
  document.querySelectorAll('.close').forEach(el => el.onclick = () => { state.modal = null; render() })
  document.querySelector('.overlay')?.addEventListener('click', e => { if (e.target.classList.contains('overlay')) { state.modal = null; render() } })
  document.querySelector('#approveBtn')?.addEventListener('click', () => { const name = state.selected.owner; state.approved.add(state.selected.id); state.modal = null; render(); toast(`Outreach approved · Task assigned to ${name}`) })
  document.querySelector('#copyBtn')?.addEventListener('click', async () => { await navigator.clipboard?.writeText(`${state.selected.subject}\n\n${state.selected.message}`); toast('Draft copied to clipboard') })
  document.querySelectorAll('[data-nav]').forEach(el => el.addEventListener('click', event => {
    event.preventDefault()
    const target = el.dataset.nav
    if (target === 'sources') { state.modal = 'sources'; render() }
    else if (target === 'model' || target === 'plays') { state.modal = 'model'; render() }
    else if (target === 'accounts') toast('All client accounts are shown in the portfolio list')
    else if (target === 'tasks') toast(state.approved.size ? `${state.approved.size} demo task staged` : 'No tasks staged yet')
  }))
}

render()
getIntegrationStatus().then(status => { state.integration = status; render() }).catch(() => { state.integration = { mode: 'demo' }; render() })
