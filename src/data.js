const heroAccounts = [
  {
    id: 1, company: 'Acme', domain: 'acme.example', initials: 'AC', color: '#d9f65a',
    industry: 'B2B SaaS', owner: 'Maya Chen', score: 94, confidence: 'High', value: '€60K', status: 'Ready',
    recommendation: 'Expand paid media and launch the France campaign',
    action: 'Propose a 30% scope increase with a 60-day French acquisition pilot.',
    signals: [
      { type: 'spend', label: 'Ad spend up 34%', detail: 'Over the last 90 days', points: 20, icon: '€' },
      { type: 'performance', label: 'ROAS improved 23%', detail: 'Sustained for 12 consecutive weeks', points: 30, icon: '↗' },
      { type: 'funding', label: 'Raised €12M Series B', detail: 'Announced 8 days ago', points: 20, icon: '◆' },
      { type: 'leadership', label: 'New CMO appointed', detail: 'Joined 12 days ago', points: 10, icon: '★' },
      { type: 'market', label: 'France expansion detected', detail: 'French site and hiring activity launched', points: 14, icon: '◉' }
    ],
    contact: { name: 'Camille Laurent', title: 'Chief Marketing Officer', email: 'camille@acme.example' },
    subject: 'A France growth plan built on Acme’s paid-media momentum',
    message: `Hi Camille,\n\nAcme’s ROAS has improved 23% while ad spend increased 34%, giving us a strong base for the France expansion. Combined with the recent Series B, the timing looks right for a controlled market-entry test.\n\nWe recommend increasing paid-media scope and launching a 60-day French acquisition pilot with clear efficiency guardrails.\n\nWould a 30-minute strategy review next week be useful?\n\nBest,\nMaya`
  },
  {
    id: 2, company: 'Northstar Health', domain: 'northstar.health', initials: 'NH', color: '#96e6ff',
    industry: 'HealthTech', owner: 'Theo Martin', score: 84, confidence: 'High', value: '€56K',
    recommendation: 'Launch campaigns in the DACH market',
    action: 'Book a market-entry strategy review with the new CMO.',
    signals: [
      { type: 'performance', label: 'CPA improved 31%', detail: 'Best result in 4 quarters', points: 30, icon: '↗' },
      { type: 'leadership', label: 'New CMO appointed', detail: 'Joined 12 days ago', points: 15, icon: '★' },
      { type: 'market', label: 'DACH expansion detected', detail: 'New German careers page', points: 14, icon: '◉' },
      { type: 'hiring', label: 'Hiring demand generation', detail: '4 relevant open roles', points: 15, icon: '+' },
      { type: 'spend', label: 'Spend up 12%', detail: 'Over last 90 days', points: 10, icon: '€' }
    ],
    contact: { name: 'Jonas Klein', title: 'Chief Marketing Officer', email: 'jonas@northstar.health' },
    subject: 'A DACH launch plan built on what is already working',
    message: `Hi Jonas,\n\nCongratulations on joining Northstar. We’ve been reviewing the recent campaign momentum and the signals around your DACH expansion. With CPA down 31%, there’s a strong foundation to carry into the new market.\n\nWe’d like to share a focused launch plan covering channel mix, localisation and a 60-day test budget.\n\nCould we walk you through it next week?\n\nBest,\nTheo`
  },
  {
    id: 3, company: 'Flux Commerce', domain: 'fluxcommerce.com', initials: 'FC', color: '#ffbd80',
    industry: 'E-commerce SaaS', owner: 'Maya Chen', score: 78, confidence: 'High', value: '€42K',
    recommendation: 'Add lifecycle and retention marketing',
    action: 'Offer a retention audit and lifecycle campaign pilot.',
    signals: [
      { type: 'performance', label: 'Conversion volume up 42%', detail: 'Quarter over quarter', points: 30, icon: '↗' },
      { type: 'tech', label: 'Adopted Braze', detail: 'Detected 19 days ago', points: 13, icon: '◇' },
      { type: 'hiring', label: 'Lifecycle marketer hired', detail: 'Started this week', points: 15, icon: '+' },
      { type: 'spend', label: 'Spend stable', detail: 'Strong efficiency at current level', points: 15, icon: '€' },
      { type: 'headcount', label: 'Team growth at 9%', detail: 'Last 6 months', points: 5, icon: '◎' }
    ],
    contact: { name: 'Sam Okafor', title: 'Head of Growth', email: 'sam@fluxcommerce.com' },
    subject: 'Turning Flux’s acquisition growth into retention',
    message: `Hi Sam,\n\nFlux’s conversion volume is up 42% this quarter. With Braze now in the stack and lifecycle expertise joining the team, this looks like the right moment to connect acquisition with retention.\n\nWe’ve outlined a lightweight lifecycle pilot focused on activating and retaining the customers your paid campaigns are bringing in.\n\nOpen to a quick working session?\n\nBest,\nMaya`
  },
  {
    id: 4, company: 'Kite Financial', domain: 'kitefinancial.io', initials: 'KF', color: '#d7c3ff',
    industry: 'FinTech', owner: 'Ravi Patel', score: 67, confidence: 'Medium', value: '€35K',
    recommendation: 'Test an account-based marketing pilot',
    action: 'Create a low-risk 6-week ABM proposal.',
    signals: [
      { type: 'performance', label: 'ROAS at 3.7×', detail: 'Improving for 8 weeks', points: 25, icon: '↗' },
      { type: 'hiring', label: 'Enterprise sales team growing', detail: '6 open account executive roles', points: 15, icon: '+' },
      { type: 'tech', label: 'Added 6sense', detail: 'Intent tooling detected', points: 12, icon: '◇' },
      { type: 'spend', label: 'Spend up 8%', detail: 'Month over month', points: 10, icon: '€' },
      { type: 'headcount', label: 'Headcount stable', detail: 'No material change', points: 5, icon: '◎' }
    ],
    contact: { name: 'Ava Murphy', title: 'Director of Demand Gen', email: 'ava@kitefinancial.io' },
    subject: 'A focused ABM test for Kite’s enterprise motion',
    message: `Hi Ava,\n\nKite’s campaign efficiency has been trending upward, and the investment in enterprise sales and intent tooling creates a good opening for a more targeted motion.\n\nWe’ve designed a six-week ABM pilot that can validate the opportunity before a wider commitment.\n\nWould you like to review the target-account and measurement plan?\n\nBest,\nRavi`
  },
  {
    id: 5, company: 'Morrow Energy', domain: 'morrow.energy', initials: 'ME', color: '#8ce3bf',
    industry: 'ClimateTech', owner: 'Theo Martin', score: 58, confidence: 'Medium', value: '€28K',
    recommendation: 'Run a creative refresh workshop',
    action: 'Monitor for stronger budget or hiring signals.',
    signals: [
      { type: 'performance', label: 'CTR declining 9%', detail: 'Creative fatigue emerging', points: 12, icon: '↘' },
      { type: 'funding', label: 'Grant funding awarded', detail: '€2.4M public grant', points: 16, icon: '◆' },
      { type: 'hiring', label: 'Brand designer role open', detail: 'Posted 14 days ago', points: 12, icon: '+' },
      { type: 'spend', label: 'Spend unchanged', detail: 'Last 3 months', points: 10, icon: '€' },
      { type: 'market', label: 'New product page live', detail: 'Commercial solar offering', points: 8, icon: '◉' }
    ],
    contact: { name: 'Nora Byrne', title: 'Marketing Director', email: 'nora@morrow.energy' },
    subject: 'A creative refresh for Morrow’s next campaign',
    message: `Hi Nora,\n\nWe noticed the early signs of creative fatigue in the current campaign, just as Morrow’s new commercial solar offer is coming online.\n\nA focused creative workshop could give the launch a stronger platform without changing the broader media plan.\n\nWould it be helpful if we brought three new campaign territories to a working session?\n\nBest,\nTheo`
  }
]

const companyRoots = ['Aster', 'Beacon', 'Cinder', 'Drift', 'Evergreen', 'Fable', 'Grove', 'Harbor', 'Ion', 'Juniper', 'Keystone', 'Lumen', 'Meridian', 'Nimbus', 'Orchid', 'Pioneer', 'Quarry', 'Rivet', 'Summit', 'Tandem']
const companySuffixes = ['Analytics', 'Cloud', 'Commerce', 'Digital', 'Health']
const industries = ['B2B SaaS', 'FinTech', 'HealthTech', 'E-commerce', 'ClimateTech']
const owners = ['Maya Chen', 'Theo Martin', 'Ravi Patel', 'Leah Byrne']
const recommendations = ['Increase paid media budget', 'Launch a regional campaign', 'Add lifecycle marketing', 'Test an ABM pilot', 'Run a creative refresh']
const colors = ['#d9f65a', '#96e6ff', '#ffbd80', '#d7c3ff', '#8ce3bf']

const generatedAccounts = Array.from({ length: 95 }, (_, index) => {
  const id = index + 6
  const root = companyRoots[index % companyRoots.length]
  const suffix = companySuffixes[Math.floor(index / companyRoots.length)]
  const company = `${root} ${suffix}`
  const score = index < 6 ? 80 + (index % 6) : 35 + ((id * 17) % 44)
  const high = score >= 80
  const emerging = score >= 65
  const recommendation = recommendations[id % recommendations.length]
  const valueNumber = 12 + ((id * 7) % 68)
  return {
    id, company, domain: `${root.toLowerCase()}-${suffix.toLowerCase()}.example`, initials: `${root[0]}${suffix[0]}`, color: colors[id % colors.length],
    industry: industries[id % industries.length], owner: owners[id % owners.length], score,
    confidence: high ? 'High' : emerging ? 'Medium' : 'Low', value: `€${valueNumber}K`, status: high ? 'Ready' : emerging ? 'Review' : 'Monitoring',
    recommendation, action: `${recommendation} with a controlled 60-day test.`,
    signals: [
      { type: 'performance', label: `ROAS ${score > 62 ? 'improved' : 'stable'} ${8 + (id % 18)}%`, detail: 'Trailing 90-day agency performance', points: Math.min(30, 12 + (score % 19)), icon: '↗' },
      { type: 'spend', label: `Ad spend up ${4 + (id % 27)}%`, detail: 'Compared with prior period', points: Math.min(20, 6 + (id % 15)), icon: '€' },
      ...(emerging ? [{ type: id % 2 ? 'hiring' : 'funding', label: id % 2 ? 'Growth hiring detected' : 'Recent funding detected', detail: `${3 + (id % 24)} days ago`, points: 14 + (id % 7), icon: id % 2 ? '+' : '◆' }] : []),
      ...(high ? [{ type: 'leadership', label: 'Senior marketing change', detail: 'Detected by external company research', points: 10, icon: '★' }] : [])
    ],
    contact: { name: `Alex ${root}`, title: high ? 'VP Marketing' : 'Head of Growth', email: `alex@${root.toLowerCase()}-${suffix.toLowerCase()}.example` },
    subject: `A growth idea for ${company}`,
    message: `Hi Alex,\n\nWe have reviewed ${company}’s recent campaign momentum and see a focused opportunity to ${recommendation.toLowerCase()}.\n\nWould a short strategy review next week be useful?\n\nBest,\n${owners[id % owners.length].split(' ')[0]}`
  }
})

export const accounts = [...heroAccounts, ...generatedAccounts]
