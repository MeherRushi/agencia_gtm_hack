import { accounts } from './data.js'
import { syncUnifySignals } from './unify.js'

const state = { selected: accounts[0], filter: 'all', query: '', approved: new Set(), modal: null, syncing: false, lastSync: '4 min ago' }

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
          <a class="active" href="#"><span>⌁</span> Growth signals <b>${accounts.filter(x => x.score >= 65).length}</b></a>
          <a href="#"><span>▦</span> Client accounts</a>
          <a href="#"><span>▷</span> Plays</a>
          <a href="#"><span>✓</span> Tasks <i>${state.approved.size}</i></a>
        </nav>
        <div class="side-label">WORKSPACE</div>
        <nav>
          <a href="#"><span>⌘</span> Signal sources</a>
          <a href="#"><span>⚙</span> Scoring model</a>
        </nav>
        <div class="side-foot">
          <div class="unify"><span class="pulse"></span><div><small>DEMO CONNECTOR</small><strong>Unify signals</strong></div></div>
          <div class="user"><div class="avatar">MC</div><div><strong>Maya Chen</strong><small>Growth Director</small></div><button>···</button></div>
        </div>
      </aside>
      <main>
        <header>
          <div><div class="eyebrow">CLIENT INTELLIGENCE</div><h1>Growth signals</h1><p>Know which clients are ready to grow—and why now.</p></div>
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
            <div class="recommendation">
              <div class="rec-title"><span>✦</span><div><small>RECOMMENDED PLAY</small><strong>${a.recommendation}</strong></div></div>
              <p>${a.action}</p>
              <div class="contact"><span class="contact-avatar">${a.contact.name.split(' ').map(n => n[0]).join('')}</span><div><small>BEST CONTACT</small><strong>${a.contact.name}</strong><span>${a.contact.title}</span></div><em>Enriched by Unify</em></div>
              <div class="rec-actions"><button class="ghost" id="previewBtn">Preview outreach</button><button class="primary" id="taskBtn">${state.approved.has(a.id) ? '✓ Task created' : 'Create AM task →'}</button></div>
            </div>
          </div>
        </section>
        <footer><span><i></i> Demo connector healthy</span><span>Last synced with Unify ${state.lastSync}</span></footer>
      </main>
    </div>
    <div id="toast"></div>
    ${state.modal ? modalMarkup() : ''}
  `
  bindEvents()
}

function modalMarkup() {
  const a = state.selected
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
  document.querySelector('#taskBtn').onclick = () => { state.approved.add(state.selected.id); render(); toast(`Task created for ${state.selected.owner}`) }
  document.querySelectorAll('.close').forEach(el => el.onclick = () => { state.modal = null; render() })
  document.querySelector('.overlay')?.addEventListener('click', e => { if (e.target.classList.contains('overlay')) { state.modal = null; render() } })
  document.querySelector('#approveBtn')?.addEventListener('click', () => { const name = state.selected.owner; state.approved.add(state.selected.id); state.modal = null; render(); toast(`Outreach approved · Task assigned to ${name}`) })
  document.querySelector('#copyBtn')?.addEventListener('click', async () => { await navigator.clipboard?.writeText(`${state.selected.subject}\n\n${state.selected.message}`); toast('Draft copied to clipboard') })
}

render()
