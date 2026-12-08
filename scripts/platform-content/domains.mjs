#!/usr/bin/env node
/**
 * Industry domain deep-dive skills + block exams for Product × verticals.
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeMock, writeQuiz, writeText } from './fs-utils.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const content = join(root, 'content');

const DOMAINS = [
  {
    slug: 'gamedev',
    skill: 'domain-gamedev',
    title: 'GameDev',
    competency: 'product-sense',
    theory: `# GameDev product analytics

Mobile and live-ops games run on **retention**, **session quality**, and **monetisation per active user**.

## Core metrics

- **D1 / D7 / D30 retention** — share of installs that return on day N.
- **ARPDAU** — average revenue per daily active user; separates monetisation from audience size.
- **Payer rate** — share of actives who purchase in the window.
- **Level / content progression** — how far the average session or install goes.

## Analyst habits

- Pair retention curves with ARPDAU before declaring a monetisation win.
- Treat weekend and event spikes as volatility, not permanent lift.
- Document refund lag — recent ARPDAU looks better than it will settle.
`,
    quizzes: [
      [
        'ARPDAU meaning',
        'ARPDAU is best described as:',
        'Average net revenue per daily active user',
        ['Total IAP revenue that day', 'Revenue per paying user only'],
        'ARPDAU normalises revenue by daily actives so monetisation changes are not confused with traffic changes.',
      ],
      [
        'Retention pair',
        'A shop price cut raises ARPDAU but D7 retention falls. What should you check next?',
        'Whether fewer returning users offset monetisation gains in LTV',
        ['Ship the change immediately', 'Ignore retention because revenue rose'],
        'Short-term ARPDAU without retention can destroy lifetime value.',
      ],
      [
        'Payer rate',
        'Payer rate answers which question?',
        'What share of active users purchased in the period',
        ['How much each payer spent', 'How many installs happened'],
        'Payer rate is a conversion share among actives, not ARPPU.',
      ],
      [
        'Level metric',
        'Average level reached is most useful when:',
        'You need a progression proxy tied to content depth',
        ['You want a pure revenue KPI', 'You only care about ad impressions'],
        'Progression metrics diagnose content friction before monetisation.',
      ],
      [
        'Live ops spike',
        'A weekend event spikes DAU and ARPDAU. Best practice is to:',
        'Report the spike and compare to a rolling baseline',
        ['Treat the spike as the new permanent baseline', 'Drop weekend data forever'],
        'Event volatility should be labelled, not silently baked into targets.',
      ],
    ],
  },
  {
    slug: 'ecommerce',
    skill: 'domain-ecommerce',
    title: 'E-commerce',
    competency: 'product-sense',
    theory: `# E-commerce product analytics

Retail and marketplace analysts live in **funnels**, **order economics**, and **assortment**.

## Core metrics

- **GMV** — merchandise value of placed orders (definition varies; document it).
- **AOV** — average order value among completed (or placed) orders.
- **Checkout abandonment** — started checkouts that do not convert.
- **Repeat purchase rate** — share of buyers who purchase again in a window.

## Analyst habits

- Never equate GMV with revenue when cancel/refund rates are material.
- Segment funnels by device and new vs returning buyers.
- Watch contribution margin, not only top-line GMV, when discounting heavily.
`,
    quizzes: [
      [
        'GMV vs revenue',
        'Why is GMV a poor stand-in for revenue?',
        'It often includes cancelled or refunded orders and ignores take rate',
        ['GMV is always net of refunds', 'GMV only counts completed pickups'],
        'Teams disagree on GMV definitions; net revenue and take rate close the gap.',
      ],
      [
        'AOV use',
        'AOV is most actionable when paired with:',
        'Order count or conversion so you see mix vs volume',
        ['DAU alone', 'Server uptime'],
        'AOV without order volume can hide a shrinking funnel.',
      ],
      [
        'Checkout abandon',
        'Checkout abandonment rising while add-to-cart is flat usually points to:',
        'Friction in the checkout steps or payment options',
        ['Homepage hero copy only', 'Warehouse picking speed only'],
        'Abandonment isolates the checkout stage after intent is shown.',
      ],
      [
        'Repeat purchase',
        'Repeat purchase rate primarily measures:',
        'Loyalty / repurchase among buyers in a window',
        ['First-session activation', 'Ad click-through'],
        'It is a commerce retention proxy among people who already bought.',
      ],
      [
        'Discount tradeoff',
        'Heavy sitewide discounts lift GMV but crush contribution margin. You should:',
        'Report both volume and margin impact before celebrating GMV',
        ['Only report GMV', 'Hide margin from stakeholders'],
        'E-commerce decisions need economics, not vanity volume.',
      ],
    ],
  },
  {
    slug: 'igaming',
    skill: 'domain-igaming',
    title: 'iGaming',
    competency: 'product-sense',
    theory: `# iGaming product analytics

iGaming (online casino / sportsbook) analytics centres on **player value**, **acquisition quality**, and **responsible gaming** constraints.

## Core metrics

- **FTD (first-time depositor)** — new players who deposit for the first time.
- **GGR (gross gaming revenue)** — stakes minus player winnings before bonuses.
- **NGR (net gaming revenue)** — GGR after bonuses, rebates, and similar costs.
- **Hold %** — GGR as a percent of stakes; compare casino vs sports carefully.
- **Bonus cost efficiency** — NGR per dollar of bonus cost.
- **Reactivation rate** — lapsed depositors who return after a quiet gap.
- **VIP share of stake** — concentration of activity in the top player tier.
- **Active players** — players with a qualifying bet or login in the period.

## Analyst habits

- Separate acquisition (FTD, CPA) from engagement (active players, bets).
- Bonus cost belongs in NGR conversations — GGR alone overstates health.
- Always flag jurisdiction and responsible-gaming filters in definitions.
- Segment hold and contribution by product before declaring a market healthy.
`,
    quizzes: [
      [
        'GGR definition',
        'Gross gaming revenue (GGR) is approximately:',
        'Player stakes minus winnings before bonus costs',
        ['Deposits minus withdrawals', 'Only sportsbook margin fees'],
        'GGR is the house edge view before promotional cost.',
      ],
      [
        'NGR vs GGR',
        'NGR differs from GGR mainly because it:',
        'Subtracts bonuses, rebates, and similar player incentives',
        ['Adds affiliate CPA', 'Ignores all casino games'],
        'NGR is the closer commercial view after promo cost.',
      ],
      [
        'FTD meaning',
        'An FTD is:',
        'A player who makes their first qualifying deposit',
        ['Any registered account', 'Any player who places a free bet'],
        'FTDs measure acquisition quality beyond registration.',
      ],
      [
        'Bonus trap',
        'A campaign doubles FTDs but NGR is flat. Likely cause:',
        'Bonus cost and low-quality depositors offset GGR',
        ['The warehouse is offline', 'ARPDAU always rises with FTDs'],
        'Acquisition vanity without NGR discipline burns margin.',
      ],
      [
        'Compliance lens',
        'When publishing iGaming KPIs you should always:',
        'Document jurisdiction filters and responsible-gaming exclusions',
        ['Hide self-excluded players inside active totals quietly', 'Mix all markets without labels'],
        'Definitions must survive compliance and finance review.',
      ],
    ],
  },
];

async function writeDomainSkill(domain) {
  const skillDir = join(content, 'domains', domain.skill);
  await writeText(join(skillDir, 'theory.md'), domain.theory);

  const quizIds = [];
  for (let i = 0; i < domain.quizzes.length; i += 1) {
    const [title, prompt, answer, wrong, explanation] = domain.quizzes[i];
    const id = `${domain.skill}-q${String(i + 1).padStart(2, '0')}`;
    quizIds.push(id);
    await writeQuiz(join(skillDir, id), {
      id,
      skill: domain.skill,
      title: `${domain.title}: ${title}`,
      prompt,
      answer,
      wrong,
      explanation,
      difficulty: 2,
      roles: domain.slug === 'igaming' ? ['product', 'data', 'marketing'] : ['product'],
      competencies: [domain.competency],
      tags: ['domain', domain.slug, 'metrics'],
    });
  }

  const examQuizIds = [];
  for (let i = 0; i < 5; i += 1) {
    const [title, prompt, answer, wrong, explanation] = domain.quizzes[i];
    const id = `path-domain-${domain.slug}-exam-q${String(i + 1).padStart(2, '0')}`;
    examQuizIds.push(id);
    await writeQuiz(join(content, 'domains', 'exams', id), {
      id,
      skill: domain.skill,
      title: `${domain.title} domain exam: ${title}`,
      prompt,
      answer,
      wrong,
      explanation,
      difficulty: 3,
      roles: domain.slug === 'igaming' ? ['product', 'data', 'marketing'] : ['product'],
      competencies: [domain.competency],
      tags: ['path-exam', 'block-assessment', 'domain', domain.slug],
    });
  }

  const mockId = `path-domain-${domain.slug}-exam`;
  await writeMock(join(content, 'domains', 'exams', mockId), {
    id: mockId,
    skill: domain.skill,
    title:
      domain.slug === 'igaming'
        ? `iGaming · metrics domain exam`
        : `Product track · ${domain.title} domain exam`,
    prompt: `Timed check on ${domain.title} metrics and analyst judgment. Aim for ≥70%.`,
    minutes: 20,
    refs: examQuizIds,
    difficulty: 3,
    roles: domain.slug === 'igaming' ? ['product', 'data', 'marketing'] : ['product'],
    competencies: [domain.competency],
    tags: ['path-exam', 'block-assessment', 'domain'],
  });

  return { quizIds, mockId };
}

async function main() {
  for (const domain of DOMAINS) {
    const { mockId } = await writeDomainSkill(domain);
    console.log(`Wrote ${domain.slug} skill + ${mockId}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
