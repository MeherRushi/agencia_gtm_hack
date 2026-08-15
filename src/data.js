export const accounts = [
  {
    id: 1, company: 'Arcadia Labs', domain: 'arcadialabs.ai', initials: 'AL', color: '#d9f65a',
    industry: 'AI Infrastructure', owner: 'Maya Chen', score: 92, confidence: 'Very high', value: '€84K',
    recommendation: 'Increase paid media budget by 30%',
    action: 'Propose a Q4 channel expansion into LinkedIn and ABM.',
    signals: [
      { type: 'performance', label: 'ROAS sustained at 4.8×', detail: 'Above 4× for 12 consecutive weeks', points: 30, icon: '↗' },
      { type: 'spend', label: 'Ad spend up 24%', detail: 'Month-over-month for 3 months', points: 20, icon: '€' },
      { type: 'funding', label: 'Raised €18M Series B', detail: 'Announced 8 days ago', points: 20, icon: '◆' },
      { type: 'hiring', label: 'Hiring 3 growth roles', detail: 'Head of Growth joined this month', points: 17, icon: '+' },
      { type: 'headcount', label: 'Headcount up 16%', detail: 'Over the last 6 months', points: 5, icon: '◎' }
    ],
    contact: { name: 'Elena Rossi', title: 'VP Marketing', email: 'elena@arcadialabs.ai' },
    subject: 'A timely idea for Arcadia’s next growth phase',
    message: `Hi Elena,\n\nArcadia’s paid campaigns have now held above 4× ROAS for twelve weeks—even as investment has increased. That, together with your Series B and the growth team you’re building, suggests there’s room to scale without sacrificing efficiency.\n\nWe see a clear opportunity to increase the paid media budget by 30% and test a focused LinkedIn ABM motion for your enterprise segment. I’ve mapped the expected impact and guardrails.\n\nWould a 30-minute strategy review next week be useful?\n\nBest,\nMaya`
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
