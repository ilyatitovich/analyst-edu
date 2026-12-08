#!/usr/bin/env node
/**
 * Senior iGaming depth: metrics, lifecycle/RG skills, funnel + A/B projects, notebook.
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import { writeMock, writeQuiz, writeText, writeYaml, yaml } from './fs-utils.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const content = join(root, 'content');
const ROLES = ['product', 'data', 'marketing'];

async function writeSqlKata({
  dir,
  id,
  skill,
  title,
  prompt,
  difficulty = 2,
  pg,
  ch,
  checkMode = 'resultset',
  orderSensitive = true,
  hints = [],
  tags = ['domain', 'igaming'],
  competencies = ['product-sense'],
}) {
  await mkdir(dir, { recursive: true });
  await writeText(join(dir, 'prompt.md'), prompt);
  await writeText(join(dir, 'solution.pg.sql'), pg);
  await writeText(join(dir, 'solution.ch.sql'), ch);
  await writeYaml(join(dir, `${id}.yaml`), {
    id,
    skill,
    kind: 'kata',
    difficulty,
    dataset: 'igaming',
    dialects: ['postgres', 'clickhouse'],
    title,
    prompt: './prompt.md',
    roles: ROLES,
    competencies,
    tags,
    hints,
    solution: {
      postgres: './solution.pg.sql',
      clickhouse: './solution.ch.sql',
    },
    check: {
      mode: checkMode,
      order_sensitive: orderSensitive,
      float_epsilon: 0.02,
      hidden_variants: ['igaming_v2'],
    },
  });
}

async function writeMetric(slug, body) {
  await writeYaml(join(content, 'metrics', `${slug}.yaml`), body);
}

async function writeSkillQuizzes(skillDir, skill, title, quizzes, competency = 'product-sense') {
  await mkdir(skillDir, { recursive: true });
  const ids = [];
  for (let i = 0; i < quizzes.length; i += 1) {
    const [qTitle, prompt, answer, wrong, explanation] = quizzes[i];
    const id = `${skill}-q${String(i + 1).padStart(2, '0')}`;
    ids.push(id);
    await writeQuiz(join(skillDir, id), {
      id,
      skill,
      title: `${title}: ${qTitle}`,
      prompt,
      answer,
      wrong,
      explanation,
      difficulty: 2,
      roles: ROLES,
      competencies: [competency],
      tags: ['domain', 'igaming', skill],
    });
  }
  return ids;
}

async function writeBlockExam(slug, skill, title, quizzes, competency = 'product-sense') {
  const examQuizIds = [];
  for (let i = 0; i < Math.min(5, quizzes.length); i += 1) {
    const [qTitle, prompt, answer, wrong, explanation] = quizzes[i];
    const id = `path-domain-${slug}-exam-q${String(i + 1).padStart(2, '0')}`;
    examQuizIds.push(id);
    await writeQuiz(join(content, 'domains', 'exams', id), {
      id,
      skill,
      title: `${title} exam: ${qTitle}`,
      prompt,
      answer,
      wrong,
      explanation,
      difficulty: 3,
      roles: ROLES,
      competencies: [competency],
      tags: ['path-exam', 'block-assessment', 'domain', 'igaming', slug],
    });
  }
  const mockId = `path-domain-${slug}-exam`;
  await writeMock(join(content, 'domains', 'exams', mockId), {
    id: mockId,
    skill,
    title: `iGaming · ${title} exam`,
    prompt: `Timed check on ${title}. Aim for ≥70%.`,
    minutes: 20,
    refs: examQuizIds,
    difficulty: 3,
    roles: ROLES,
    competencies: [competency],
    tags: ['path-exam', 'block-assessment', 'domain', 'igaming'],
  });
  return mockId;
}

async function writeProjectOverview(dir, id, skill, title, prompt, hints) {
  await mkdir(dir, { recursive: true });
  await writeText(join(dir, 'prompt.md'), prompt);
  await writeYaml(join(dir, `${id}.yaml`), {
    id,
    skill,
    kind: 'project',
    difficulty: 4,
    dataset: 'igaming',
    dialects: ['postgres', 'clickhouse'],
    title,
    prompt: './prompt.md',
    roles: ROLES,
    competencies: ['product-sense'],
    tags: ['domain', 'igaming', 'project'],
    hints,
    check: {
      mode: 'rubric',
      order_sensitive: false,
      float_epsilon: 0.01,
      hidden_variants: [],
    },
  });
}

async function main() {
  // --- Metrics ---
  await writeMetric('hold_pct', {
    slug: 'hold_pct',
    title: 'Hold %',
    domain: 'igaming',
    dataset: 'igaming',
    definition:
      'House hold as a percent of stakes: GGR divided by total stake in the period (×100).',
    formula: 'Hold % = 100 * SUM(stake_usd - winnings_usd) / NULLIF(SUM(stake_usd), 0)',
    interpretation:
      'Hold % shows how much of wagered money the house retained before bonuses.\n' +
      'Casino and sportsbook holds differ — always segment by product before comparing operators.',
    pitfalls: [
      'Comparing hold across products without a product filter mixes house edges.',
      'Very small stake samples make hold % unstable.',
      'Free-bet accounting can distort stake or winnings — document the rule.',
    ],
    tags: ['igaming', 'revenue', 'monetization'],
    roles: ROLES,
    related: ['ggr', 'ngr', 'active_players'],
    sql: {
      postgres: `SELECT product,
       ROUND(100.0 * SUM(stake_usd - winnings_usd) / NULLIF(SUM(stake_usd), 0), 2) AS hold_pct
FROM bets
GROUP BY product
ORDER BY product;`,
      clickhouse: `SELECT product,
       round(100.0 * sum(stake_usd - winnings_usd) / nullIf(sum(stake_usd), 0), 2) AS hold_pct
FROM bets
GROUP BY product
ORDER BY product;`,
    },
    tasks: ['domain-igaming-004'],
  });

  await writeMetric('bonus_efficiency', {
    slug: 'bonus_efficiency',
    title: 'Bonus Cost Efficiency',
    domain: 'igaming',
    dataset: 'igaming',
    definition:
      'NGR earned per dollar of bonus cost (or GGR/bonus when NGR is not yet available). Higher is better.',
    formula: 'Bonus efficiency = NGR / NULLIF(SUM(bonus_cost_usd), 0)',
    interpretation:
      'Shows whether promotional spend is converting into net gaming revenue.\n' +
      'Channel or bonus-type cuts reveal which offers burn margin.',
    pitfalls: [
      'Timing mismatch between bonus grant and GGR can distort short windows.',
      'Zero bonus cost makes the ratio undefined — report separately.',
      'Efficiency without FTD or retention context can hide low-quality acquisition.',
    ],
    tags: ['igaming', 'revenue', 'crm'],
    roles: ROLES,
    related: ['ngr', 'ggr', 'ftd'],
    sql: {
      postgres: `WITH ggr AS (
  SELECT COALESCE(SUM(stake_usd - winnings_usd), 0) AS ggr FROM bets
),
bonus AS (
  SELECT COALESCE(SUM(bonus_cost_usd), 0) AS bonus_cost FROM bonuses
)
SELECT ROUND(((g.ggr - b.bonus_cost) / NULLIF(b.bonus_cost, 0))::numeric, 4) AS bonus_efficiency
FROM ggr g CROSS JOIN bonus b;`,
      clickhouse: `SELECT round(
         ((SELECT sum(stake_usd - winnings_usd) FROM bets)
          - (SELECT sum(bonus_cost_usd) FROM bonuses))
         / nullIf((SELECT sum(bonus_cost_usd) FROM bonuses), 0),
         4
       ) AS bonus_efficiency;`,
    },
    tasks: ['domain-igaming-005'],
  });

  await writeMetric('reactivation_rate', {
    slug: 'reactivation_rate',
    title: 'Reactivation Rate',
    domain: 'igaming',
    dataset: 'igaming',
    definition:
      'Share of previously deposited players who return with a completed deposit after a quiet gap (sandbox: ≥30 days between completed deposits).',
    formula:
      'Reactivations / eligible lapsed depositors in the window',
    interpretation:
      'Measures win-back success among players who already deposited once.\n' +
      'Pair with NGR from reactivated cohorts — volume without value is vanity.',
    pitfalls: [
      'Mixing first-time deposits with reactivations inflates acquisition.',
      'Gap length must be documented (30 vs 60 vs 90 days).',
      'Self-excluded players should be excluded from the eligible base.',
    ],
    tags: ['igaming', 'retention', 'crm'],
    roles: ROLES,
    related: ['ftd', 'active_players', 'deposit_conversion'],
    sql: {
      postgres: `-- See domain-igaming-006 for the checked kata definition.`,
      clickhouse: `-- See domain-igaming-006 for the checked kata definition.`,
    },
    tasks: ['domain-igaming-006'],
  });

  await writeMetric('vip_share', {
    slug: 'vip_share',
    title: 'VIP Share of GGR',
    domain: 'igaming',
    dataset: 'igaming',
    definition:
      'Share of total GGR coming from the top 5% of players by individual GGR (sandbox VIP definition).',
    formula: '100 * GGR_from_top_5pct_players / total_GGR',
    interpretation:
      'Concentration risk: a high VIP share means revenue depends on a thin player segment.\n' +
      'Useful for VIP CRM capacity and responsible-gaming scrutiny on high rollers.',
    pitfalls: [
      'VIP thresholds differ by operator — document the percentile or absolute cut.',
      'Self-excluded high rollers must still be handled carefully in reporting.',
      'Short windows make VIP rankings noisy.',
    ],
    tags: ['igaming', 'segmentation', 'revenue'],
    roles: ROLES,
    related: ['ggr', 'ngr', 'active_players'],
    sql: {
      postgres: `-- See domain-igaming-007 for the checked kata definition.`,
      clickhouse: `-- See domain-igaming-007 for the checked kata definition.`,
    },
    tasks: ['domain-igaming-007'],
  });

  // --- Expand domain-igaming theory ---
  await writeText(
    join(content, 'domains', 'domain-igaming', 'theory.md'),
    `# iGaming product analytics

iGaming (online casino / sportsbook) analytics centres on **player value**, **acquisition quality**, and **responsible gaming** constraints.

## Core metrics

- **FTD (first-time depositor)** — new players who deposit for the first time.
- **GGR (gross gaming revenue)** — stakes minus player winnings before bonuses.
- **NGR (net gaming revenue)** — GGR after bonuses, rebates, and similar costs.
- **Hold %** — GGR as a percent of stakes; compare casino vs sports carefully.
- **Bonus cost efficiency** — NGR per dollar of bonus cost.
- **Reactivation rate** — lapsed depositors who return after a quiet gap.
- **VIP share of GGR** — concentration of revenue in the top player tier.
- **Active players** — players with a qualifying bet or login in the period.

## Sandbox tables (\`igaming\`)

- \`players\` — registration, channel, jurisdiction, self-exclusion flag
- \`deposits\` — amounts, status, \`is_first_deposit\`
- \`ab_assignments\` — experiment assignments (e.g. welcome bonus tests)
- \`bets\` — stake / winnings by product (casino vs sports)
- \`bonuses\` — promotional cost used in NGR

## Analyst habits

- Separate acquisition (FTD, CPA) from engagement (active players, bets).
- Bonus cost belongs in NGR conversations — GGR alone overstates health.
- Always flag jurisdiction and responsible-gaming filters in definitions.
- Segment hold and contribution by product before declaring a market healthy.
`,
  );

  // Update existing quiz/kata roles to include data + marketing (rewrite quiz YAMLs via domains.mjs pattern — patch key katas roles)
  for (const n of ['001', '002', '003']) {
    const ypath = join(
      content,
      'domains',
      'domain-igaming',
      `domain-igaming-${n}`,
      `domain-igaming-${n}.yaml`,
    );
    const { readFile } = await import('node:fs/promises');
    const raw = yaml.parse(await readFile(ypath, 'utf8'));
    raw.roles = ROLES;
    await writeYaml(ypath, raw);
  }
  for (let i = 1; i <= 5; i += 1) {
    const id = `domain-igaming-q${String(i).padStart(2, '0')}`;
    const ypath = join(content, 'domains', 'domain-igaming', id, `${id}.yaml`);
    const { readFile } = await import('node:fs/promises');
    const raw = yaml.parse(await readFile(ypath, 'utf8'));
    raw.roles = ROLES;
    await writeYaml(ypath, raw);
  }
  for (let i = 1; i <= 5; i += 1) {
    const id = `path-domain-igaming-exam-q${String(i).padStart(2, '0')}`;
    const ypath = join(content, 'domains', 'exams', id, `${id}.yaml`);
    const { readFile } = await import('node:fs/promises');
    const raw = yaml.parse(await readFile(ypath, 'utf8'));
    raw.roles = ROLES;
    await writeYaml(ypath, raw);
  }
  {
    const ypath = join(
      content,
      'domains',
      'exams',
      'path-domain-igaming-exam',
      'path-domain-igaming-exam.yaml',
    );
    const { readFile } = await import('node:fs/promises');
    const raw = yaml.parse(await readFile(ypath, 'utf8'));
    raw.roles = ROLES;
    raw.title = 'iGaming · metrics domain exam';
    await writeYaml(ypath, raw);
  }

  // New metric katas
  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'domain-igaming-004'),
    id: 'domain-igaming-004',
    skill: 'domain-igaming',
    title: 'Hold % by product',
    prompt:
      'Return one row per `product` with columns `product` and `hold_pct`, where hold % is `100 * SUM(stake_usd - winnings_usd) / SUM(stake_usd)`, rounded to 2 decimals. Order by `product`.',
    difficulty: 2,
    hints: [
      'Hold % is GGR as a percent of stakes',
      'Group by product so casino and sports stay separate',
    ],
    pg: `SELECT product,
       ROUND(100.0 * SUM(stake_usd - winnings_usd) / NULLIF(SUM(stake_usd), 0), 2) AS hold_pct
FROM bets
GROUP BY product
ORDER BY product;`,
    ch: `SELECT product,
       round(100.0 * sum(stake_usd - winnings_usd) / nullIf(sum(stake_usd), 0), 2) AS hold_pct
FROM bets
GROUP BY product
ORDER BY product;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'domain-igaming-005'),
    id: 'domain-igaming-005',
    skill: 'domain-igaming',
    title: 'Overall bonus efficiency',
    prompt:
      'Return a single row with column `bonus_efficiency` = NGR / total bonus cost, rounded to 4 decimals. NGR = SUM(stake - winnings) - SUM(bonus_cost_usd).',
    difficulty: 3,
    checkMode: 'scalar',
    orderSensitive: false,
    hints: [
      'NGR = GGR - bonus cost',
      'Divide NGR by total bonus_cost_usd',
    ],
    pg: `WITH ggr AS (
  SELECT COALESCE(SUM(stake_usd - winnings_usd), 0) AS ggr FROM bets
),
bonus AS (
  SELECT COALESCE(SUM(bonus_cost_usd), 0) AS bonus_cost FROM bonuses
)
SELECT ROUND(((g.ggr - b.bonus_cost) / NULLIF(b.bonus_cost, 0))::numeric, 4) AS bonus_efficiency
FROM ggr g CROSS JOIN bonus b;`,
    ch: `SELECT round(
         ((SELECT sum(stake_usd - winnings_usd) FROM bets)
          - (SELECT sum(bonus_cost_usd) FROM bonuses))
         / nullIf((SELECT sum(bonus_cost_usd) FROM bonuses), 0),
         4
       ) AS bonus_efficiency;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'domain-igaming-006'),
    id: 'domain-igaming-006',
    skill: 'domain-igaming',
    title: 'Reactivated depositors',
    prompt:
      'Count distinct non-self-excluded players who have at least two completed deposits with ≥30 days between consecutive completed deposits. Return one column `reactivated_players`.',
    difficulty: 3,
    checkMode: 'scalar',
    orderSensitive: false,
    hints: [
      'Use LAG over completed deposits ordered by time per player',
      'Exclude players where is_self_excluded is true',
    ],
    pg: `WITH completed AS (
  SELECT d.player_id, d.deposited_at,
         LAG(d.deposited_at) OVER (PARTITION BY d.player_id ORDER BY d.deposited_at) AS prev_at
  FROM deposits d
  JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND NOT p.is_self_excluded
)
SELECT COUNT(DISTINCT player_id)::bigint AS reactivated_players
FROM completed
WHERE prev_at IS NOT NULL
  AND deposited_at >= prev_at + INTERVAL '30 days';`,
    ch: `WITH completed AS (
  SELECT d.player_id, d.deposited_at,
         lagInFrame(d.deposited_at) OVER (PARTITION BY d.player_id ORDER BY d.deposited_at
           ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) AS prev_at
  FROM deposits d
  INNER JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND p.is_self_excluded = 0
)
SELECT countDistinct(player_id) AS reactivated_players
FROM completed
WHERE prev_at IS NOT NULL
  AND deposited_at >= prev_at + INTERVAL 30 DAY;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'domain-igaming-007'),
    id: 'domain-igaming-007',
    skill: 'domain-igaming',
    title: 'VIP share of GGR',
    prompt:
      'Define VIP players as the top 5% by player GGR (stake - winnings). Return one row with `vip_share_pct` = 100 * VIP GGR / total GGR, rounded to 2 decimals. Use CEIL(0.05 * player_count) as the VIP headcount (at least 1).',
    difficulty: 4,
    checkMode: 'scalar',
    orderSensitive: false,
    hints: [
      'Aggregate GGR per player first',
      'Take the top CEIL(5% of players) by GGR',
    ],
    pg: `WITH player_ggr AS (
  SELECT player_id, SUM(stake_usd - winnings_usd) AS ggr
  FROM bets
  GROUP BY player_id
),
ranked AS (
  SELECT player_id, ggr,
         ROW_NUMBER() OVER (ORDER BY ggr DESC) AS rn,
         COUNT(*) OVER () AS n_players
  FROM player_ggr
),
vip AS (
  SELECT ggr
  FROM ranked
  WHERE rn <= GREATEST(1, CEIL(0.05 * n_players))
)
SELECT ROUND(100.0 * SUM(v.ggr) / NULLIF((SELECT SUM(ggr) FROM player_ggr), 0), 2) AS vip_share_pct
FROM vip v;`,
    ch: `WITH player_ggr AS (
  SELECT player_id, sum(stake_usd - winnings_usd) AS ggr
  FROM bets
  GROUP BY player_id
),
ranked AS (
  SELECT player_id, ggr,
         row_number() OVER (ORDER BY ggr DESC) AS rn,
         count() OVER () AS n_players
  FROM player_ggr
),
vip AS (
  SELECT ggr
  FROM ranked
  WHERE rn <= greatest(1, ceil(0.05 * n_players))
)
SELECT round(100.0 * sum(ggr) / nullIf((SELECT sum(ggr) FROM player_ggr), 0), 2) AS vip_share_pct
FROM vip;`,
  });

  // --- Lifecycle skill ---
  const lifecycleQuizzes = [
    [
      'RFM meaning',
      'In player analytics, RFM usually stands for:',
      'Recency, Frequency, Monetary value',
      ['Risk, Fraud, Margin', 'Retention, Funnel, Monetisation'],
      'RFM segments players by how recently and often they play or deposit, and how much they spend.',
    ],
    [
      'Cohort retention',
      'A registration-month cohort retention chart answers:',
      'What share of each signup cohort is still active on day N',
      ['Only how many FTDs arrived yesterday', 'Only Hold % by product'],
      'Cohorts keep acquisition timing fixed so retention is comparable.',
    ],
    [
      'Churn propensity',
      'A deposit-churn propensity score is most useful when:',
      'You rank players for win-back or RG review before they fully lapse',
      ['You replace NGR reporting entirely', 'You ban all low-frequency players'],
      'Propensity is a prioritisation tool, not a finance KPI.',
    ],
    [
      'One-and-done',
      'A high share of FTDs with only one completed deposit usually signals:',
      'Weak activation or bonus-driven acquisition quality issues',
      ['Perfect VIP health', 'That Hold % is too high'],
      'One-and-done rates diagnose early lifecycle leakage after FTD.',
    ],
    [
      'Lifecycle vs acquisition',
      'When leadership asks for “more players,” a lifecycle analyst should still report:',
      'Retention, reactivation, and NGR quality alongside FTD volume',
      ['Only registration counts', 'Only sportsbook odds'],
      'Volume without value and retention is a vanity funnel.',
    ],
  ];

  const lifecycleDir = join(content, 'domains', 'domain-igaming-lifecycle');
  await writeText(
    join(lifecycleDir, 'theory.md'),
    `# iGaming player lifecycle

Lifecycle analytics follows players from **registration → FTD → repeat deposit → lapse → reactivation** (or churn).

## Building blocks

- **RFM** — Recency / Frequency / Monetary cuts on deposits or bets to segment CRM and VIP queues.
- **Cohorts** — fix registration (or FTD) month and track active or depositing share on day N.
- **One-and-done rate** — FTDs who never make a second completed deposit.
- **Churn propensity** — a simple risk score from recency, frequency, and spend to prioritise outreach (not a legal RG decision by itself).

## Sandbox habits

- Use completed deposits for monetary/frequency unless the question asks for bets.
- Exclude or flag self-excluded players in engagement denominators.
- Pair every retention chart with an NGR or deposit-value view.
`,
  );
  await writeSkillQuizzes(
    lifecycleDir,
    'domain-igaming-lifecycle',
    'iGaming lifecycle',
    lifecycleQuizzes,
  );
  await writeBlockExam(
    'igaming-lifecycle',
    'domain-igaming-lifecycle',
    'Player lifecycle',
    lifecycleQuizzes,
  );

  await writeSqlKata({
    dir: join(lifecycleDir, 'domain-igaming-lifecycle-001'),
    id: 'domain-igaming-lifecycle-001',
    skill: 'domain-igaming-lifecycle',
    title: 'FTD one-and-done rate',
    prompt:
      'Among players with a completed first deposit, what percent never make a second completed deposit? Return `one_and_done_pct` rounded to 2 decimals.',
    difficulty: 3,
    checkMode: 'scalar',
    orderSensitive: false,
    hints: [
      'Count FTDs from is_first_deposit + completed',
      'Left-anti-join against later completed deposits',
    ],
    tags: ['domain', 'igaming', 'lifecycle'],
    pg: `WITH ftds AS (
  SELECT DISTINCT player_id
  FROM deposits
  WHERE is_first_deposit AND status = 'completed'
),
repeaters AS (
  SELECT DISTINCT d.player_id
  FROM deposits d
  JOIN ftds f ON f.player_id = d.player_id
  WHERE d.status = 'completed'
    AND NOT d.is_first_deposit
)
SELECT ROUND(
         100.0 * COUNT(*) FILTER (WHERE r.player_id IS NULL) / NULLIF(COUNT(*), 0),
         2
       ) AS one_and_done_pct
FROM ftds f
LEFT JOIN repeaters r ON r.player_id = f.player_id;`,
    ch: `WITH ftds AS (
  SELECT DISTINCT player_id
  FROM deposits
  WHERE is_first_deposit = 1 AND status = 'completed'
),
repeaters AS (
  SELECT DISTINCT d.player_id
  FROM deposits d
  INNER JOIN ftds f ON f.player_id = d.player_id
  WHERE d.status = 'completed'
    AND d.is_first_deposit = 0
)
SELECT round(
         100.0 * countIf(r.player_id IS NULL) / nullIf(count(), 0),
         2
       ) AS one_and_done_pct
FROM ftds f
LEFT JOIN repeaters r ON r.player_id = f.player_id;`,
  });

  await writeSqlKata({
    dir: join(lifecycleDir, 'domain-igaming-lifecycle-002'),
    id: 'domain-igaming-lifecycle-002',
    skill: 'domain-igaming-lifecycle',
    title: 'RFM snapshot counts',
    prompt:
      'Build a simple RFM cut on completed deposits: Recency = days since last completed deposit vs max deposit day in the table; Frequency = completed deposit count; Monetary = sum amount_usd. Return one row with columns `hot` (recency ≤ 30 AND frequency ≥ 3), `warm` (not hot, recency ≤ 90), and `cold` (everyone else among depositors). Counts are distinct players.',
    difficulty: 3,
    orderSensitive: false,
    hints: [
      'Aggregate per player first',
      'Use the global max deposited_at as “today” for recency',
    ],
    tags: ['domain', 'igaming', 'lifecycle'],
    pg: `WITH bounds AS (
  SELECT MAX(deposited_at) AS as_of FROM deposits WHERE status = 'completed'
),
rfm AS (
  SELECT d.player_id,
         EXTRACT(EPOCH FROM (b.as_of - MAX(d.deposited_at))) / 86400.0 AS recency_days,
         COUNT(*)::int AS frequency,
         SUM(d.amount_usd) AS monetary
  FROM deposits d
  CROSS JOIN bounds b
  WHERE d.status = 'completed'
  GROUP BY d.player_id, b.as_of
)
SELECT
  COUNT(*) FILTER (WHERE recency_days <= 30 AND frequency >= 3)::bigint AS hot,
  COUNT(*) FILTER (WHERE NOT (recency_days <= 30 AND frequency >= 3) AND recency_days <= 90)::bigint AS warm,
  COUNT(*) FILTER (WHERE recency_days > 90 OR (recency_days > 30 AND frequency < 3 AND recency_days > 90))::bigint
    + COUNT(*) FILTER (WHERE NOT (recency_days <= 30 AND frequency >= 3) AND NOT (recency_days <= 90))::bigint AS cold
FROM rfm;`,
    // Simpler cold definition in both dialects:
    ch: `WITH bounds AS (
  SELECT max(deposited_at) AS as_of FROM deposits WHERE status = 'completed'
),
rfm AS (
  SELECT d.player_id,
         dateDiff('day', max(d.deposited_at), b.as_of) AS recency_days,
         count() AS frequency,
         sum(d.amount_usd) AS monetary
  FROM deposits d
  CROSS JOIN bounds b
  WHERE d.status = 'completed'
  GROUP BY d.player_id, b.as_of
)
SELECT
  countIf(recency_days <= 30 AND frequency >= 3) AS hot,
  countIf(NOT (recency_days <= 30 AND frequency >= 3) AND recency_days <= 90) AS warm,
  countIf(NOT (recency_days <= 30 AND frequency >= 3) AND NOT (recency_days <= 90)) AS cold
FROM rfm;`,
  });

  // Fix PG cold to match CH logic exactly
  await writeText(
    join(lifecycleDir, 'domain-igaming-lifecycle-002', 'solution.pg.sql'),
    `WITH bounds AS (
  SELECT MAX(deposited_at) AS as_of FROM deposits WHERE status = 'completed'
),
rfm AS (
  SELECT d.player_id,
         EXTRACT(EPOCH FROM (b.as_of - MAX(d.deposited_at))) / 86400.0 AS recency_days,
         COUNT(*)::int AS frequency,
         SUM(d.amount_usd) AS monetary
  FROM deposits d
  CROSS JOIN bounds b
  WHERE d.status = 'completed'
  GROUP BY d.player_id, b.as_of
)
SELECT
  COUNT(*) FILTER (WHERE recency_days <= 30 AND frequency >= 3)::bigint AS hot,
  COUNT(*) FILTER (WHERE NOT (recency_days <= 30 AND frequency >= 3) AND recency_days <= 90)::bigint AS warm,
  COUNT(*) FILTER (WHERE NOT (recency_days <= 30 AND frequency >= 3) AND NOT (recency_days <= 90))::bigint AS cold
FROM rfm;
`,
  );

  // Notebook — one-and-done among FTDs (variable check)
  const nbDir = join(lifecycleDir, 'role-igaming-nb-001');
  await mkdir(nbDir, { recursive: true });
  await writeText(
    join(nbDir, 'prompt.md'),
    `Among players with a completed first-time deposit (\`is_first_deposit\` and \`status == "completed"\`), what fraction never receive another completed deposit?

Assign that fraction (0–1) to \`result\`. Load tables from \`/data/<table>.csv\`. Add a short markdown readout naming the population, one limitation, and one CRM follow-up.
`,
  );
  await writeText(
    join(nbDir, 'solution.py'),
    `import pandas as pd
deposits = pd.read_csv("/data/deposits.csv")
completed = deposits[deposits["status"] == "completed"]
ftds = set(completed.loc[completed["is_first_deposit"].astype(str).str.lower().isin(["1", "true", "t"]), "player_id"])
repeaters = set(completed.loc[~completed["is_first_deposit"].astype(str).str.lower().isin(["1", "true", "t"]), "player_id"])
one_and_done = ftds - repeaters
result = float(len(one_and_done) / len(ftds)) if ftds else 0.0
`,
  );
  await writeFile(
    join(nbDir, 'notebook.json'),
    JSON.stringify(
      [
        {
          id: 'brief',
          type: 'markdown',
          source:
            '## FTD one-and-done\nWhat fraction of FTD players never make a second completed deposit?',
        },
        {
          id: 'analysis',
          type: 'python',
          source:
            'import pandas as pd\ndeposits = pd.read_csv("/data/deposits.csv")\n# Assign your calculation to result.',
        },
        {
          id: 'readout',
          type: 'markdown',
          source: '## Decision memo\nPopulation:\n\nFinding:\n\nLimitation and follow-up:',
        },
      ],
      null,
      2,
    ) + '\n',
  );
  // answers.json filled after dataset generate
  await writeFile(join(nbDir, 'answers.json'), JSON.stringify({ result: 0 }, null, 2) + '\n');
  await writeYaml(join(nbDir, 'role-igaming-nb-001.yaml'), {
    id: 'role-igaming-nb-001',
    skill: 'domain-igaming-lifecycle',
    kind: 'notebook',
    difficulty: 4,
    title: 'FTD one-and-done: notebook take-home',
    prompt: './prompt.md',
    runtime: 'python',
    dataset: 'igaming',
    roles: ROLES,
    competencies: ['product-sense', 'python'],
    tags: ['take-home', 'igaming', 'lifecycle'],
    hints: ['Define the FTD set before subtracting repeat depositors.'],
    check: {
      mode: 'variable',
      expected_variable: 'result',
      float_epsilon: 0.01,
      hidden_variants: ['igaming_v2'],
    },
    solution: { python: './solution.py' },
    answer: './answers.json',
    notebook: './notebook.json',
  });

  // --- RG lite skill ---
  const rgQuizzes = [
    [
      'Self-exclusion filter',
      'When publishing active-player KPIs you should:',
      'Exclude or clearly flag self-excluded accounts in the definition',
      ['Always count self-excluded players as active', 'Hide the flag from compliance'],
      'Responsible-gaming filters are part of the metric contract.',
    ],
    [
      'Affordability signal',
      'A simple sandbox affordability flag might look at:',
      'Deposit velocity or size vs a peer baseline, plus RG status',
      ['Only Hold % by sportsbook', 'Only affiliate CPA'],
      'Affordability models are conceptual prioritisation tools here — not legal determinations.',
    ],
    [
      'RG vs marketing',
      'If a high-deposit player is self-excluded, CRM should:',
      'Suppress promotional outreach and respect exclusion',
      ['Increase bonus intensity to win them back immediately', 'Ignore the flag in dashboards'],
      'RG constraints override reactivation playbooks.',
    ],
    [
      'Risk scoring use',
      'RG risk scores for analysts are best framed as:',
      'Prioritisation inputs for specialist review, with documented features',
      ['Automatic account bans without review', 'A replacement for NGR'],
      'Scores support humans; they do not replace compliance process.',
    ],
    [
      'Jurisdiction',
      'Why document jurisdiction filters on iGaming KPIs?',
      'Regulatory definitions and RG rules differ by market',
      ['Jurisdictions never affect metrics', 'Only for sports odds'],
      'UKGC/MGA-style reviews expect clear inclusion rules.',
    ],
  ];

  const rgDir = join(content, 'domains', 'domain-igaming-rg');
  await writeText(
    join(rgDir, 'theory.md'),
    `# Responsible gaming analytics (lite)

Analysts support **Responsible Gaming** and compliance with clear definitions — not by building production AML engines in a sandbox.

## What to practise here

- **Self-exclusion** — \`is_self_excluded\` must be filtered or labelled in active and CRM metrics.
- **Deposit velocity** — many completed deposits or large amounts in a short window can be a review signal.
- **Conceptual affordability** — compare a player’s recent deposit total to a jurisdiction peer median; high multiples warrant human review.
- **Handoffs** — scores and flags prioritise specialist review; they are not automatic sanctions.

## Out of scope in this skill

Full AML transaction monitoring, credit-bureau affordability APIs, and jurisdiction-specific legal text.
`,
  );
  await writeSkillQuizzes(rgDir, 'domain-igaming-rg', 'iGaming RG', rgQuizzes);
  await writeBlockExam('igaming-rg', 'domain-igaming-rg', 'Responsible gaming', rgQuizzes);

  await writeSqlKata({
    dir: join(rgDir, 'domain-igaming-rg-001'),
    id: 'domain-igaming-rg-001',
    skill: 'domain-igaming-rg',
    title: 'Active players excluding self-excluded',
    prompt:
      'Count distinct players with at least one bet who are **not** self-excluded. Return `active_players`.',
    difficulty: 2,
    checkMode: 'scalar',
    orderSensitive: false,
    hints: ['Join bets to players', 'Filter is_self_excluded'],
    tags: ['domain', 'igaming', 'rg'],
    pg: `SELECT COUNT(DISTINCT b.player_id)::bigint AS active_players
FROM bets b
JOIN players p ON p.player_id = b.player_id
WHERE NOT p.is_self_excluded;`,
    ch: `SELECT uniqExact(b.player_id) AS active_players
FROM bets b
INNER JOIN players p ON p.player_id = b.player_id
WHERE p.is_self_excluded = 0;`,
  });

  await writeSqlKata({
    dir: join(rgDir, 'domain-igaming-rg-002'),
    id: 'domain-igaming-rg-002',
    skill: 'domain-igaming-rg',
    title: 'High deposit-velocity review queue',
    prompt:
      'Return the count of non-self-excluded players with **4 or more** completed deposits. Column: `review_queue`. (Sandbox stand-in for elevated deposit velocity.)',
    difficulty: 2,
    checkMode: 'scalar',
    orderSensitive: false,
    hints: ['Filter completed deposits', 'HAVING COUNT(*) >= 4'],
    tags: ['domain', 'igaming', 'rg'],
    pg: `SELECT COUNT(*)::bigint AS review_queue
FROM (
  SELECT d.player_id
  FROM deposits d
  JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND NOT p.is_self_excluded
  GROUP BY d.player_id
  HAVING COUNT(*) >= 4
) s;`,
    ch: `SELECT count() AS review_queue
FROM (
  SELECT d.player_id
  FROM deposits d
  INNER JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND p.is_self_excluded = 0
  GROUP BY d.player_id
  HAVING count() >= 4
);`,
  });

  // --- Funnel project ---
  const funnelRoot = join(content, 'domains', 'domain-igaming', 'proj-igaming-funnel');
  await writeProjectOverview(
    funnelRoot,
    'proj-igaming-funnel',
    'domain-igaming',
    'iGaming acquisition funnel',
    `# iGaming acquisition funnel

## Case study

Growth leadership asks:

> *Where do we lose players between registration, first deposit, and a second deposit?*

Use the \`igaming\` dataset. Funnel steps (each a subset of the previous):

1. **Registered** — row in \`players\` and not self-excluded
2. **FTD** — registered players with a completed first deposit
3. **Repeat depositor** — FTD players with at least one later completed deposit

## Steps

| # | Task ID | What you produce |
| --- | --- | --- |
| 1 | \`proj-igaming-funnel-s1\` | Registered non-excluded players |
| 2 | \`proj-igaming-funnel-s2\` | FTDs among those players |
| 3 | \`proj-igaming-funnel-s3\` | Repeat depositors among FTDs |
| 4 | \`proj-igaming-funnel-s4\` | Counts + step conversion rates |

## Written conclusion (rubric)

- [ ] **Numbers** — quote all three counts and both conversion rates from step 4.
- [ ] **Biggest loss** — which transition loses more players (absolute and rate).
- [ ] **Hypothesis** — one testable reason tied to channel, bonus, or jurisdiction.
- [ ] **Caveat** — one funnel limitation.
- [ ] **Recommendation** — exactly one experiment with primary metric and ship rule.
`,
    [
      'Count distinct players, not deposit rows',
      'Keep each step a subset of the previous',
    ],
  );

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-funnel-s1'),
    id: 'proj-igaming-funnel-s1',
    skill: 'domain-igaming',
    title: 'Funnel step 1: registered players',
    prompt:
      '**Project step 1 of 4.** Count distinct non-self-excluded players. Return `registered_players`.',
    difficulty: 2,
    checkMode: 'scalar',
    orderSensitive: false,
    tags: ['domain', 'igaming', 'project'],
    pg: `SELECT COUNT(*)::bigint AS registered_players
FROM players
WHERE NOT is_self_excluded;`,
    ch: `SELECT count() AS registered_players
FROM players
WHERE is_self_excluded = 0;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-funnel-s2'),
    id: 'proj-igaming-funnel-s2',
    skill: 'domain-igaming',
    title: 'Funnel step 2: FTDs',
    prompt:
      '**Project step 2 of 4.** Among non-self-excluded players, count those with a completed first deposit. Return `ftd_players`.',
    difficulty: 2,
    checkMode: 'scalar',
    orderSensitive: false,
    tags: ['domain', 'igaming', 'project'],
    pg: `SELECT COUNT(DISTINCT p.player_id)::bigint AS ftd_players
FROM players p
JOIN deposits d ON d.player_id = p.player_id
WHERE NOT p.is_self_excluded
  AND d.is_first_deposit
  AND d.status = 'completed';`,
    ch: `SELECT uniqExact(p.player_id) AS ftd_players
FROM players p
INNER JOIN deposits d ON d.player_id = p.player_id
WHERE p.is_self_excluded = 0
  AND d.is_first_deposit = 1
  AND d.status = 'completed';`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-funnel-s3'),
    id: 'proj-igaming-funnel-s3',
    skill: 'domain-igaming',
    title: 'Funnel step 3: repeat depositors',
    prompt:
      '**Project step 3 of 4.** Among non-self-excluded FTDs (completed first deposit), count players with at least one later completed deposit. Return `repeat_depositors`.',
    difficulty: 3,
    checkMode: 'scalar',
    orderSensitive: false,
    tags: ['domain', 'igaming', 'project'],
    pg: `WITH ftds AS (
  SELECT DISTINCT p.player_id
  FROM players p
  JOIN deposits d ON d.player_id = p.player_id
  WHERE NOT p.is_self_excluded
    AND d.is_first_deposit
    AND d.status = 'completed'
)
SELECT COUNT(DISTINCT f.player_id)::bigint AS repeat_depositors
FROM ftds f
JOIN deposits d ON d.player_id = f.player_id
WHERE d.status = 'completed'
  AND NOT d.is_first_deposit;`,
    ch: `WITH ftds AS (
  SELECT DISTINCT p.player_id
  FROM players p
  INNER JOIN deposits d ON d.player_id = p.player_id
  WHERE p.is_self_excluded = 0
    AND d.is_first_deposit = 1
    AND d.status = 'completed'
)
SELECT uniqExact(f.player_id) AS repeat_depositors
FROM ftds f
INNER JOIN deposits d ON d.player_id = f.player_id
WHERE d.status = 'completed'
  AND d.is_first_deposit = 0;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-funnel-s4'),
    id: 'proj-igaming-funnel-s4',
    skill: 'domain-igaming',
    title: 'Funnel step 4: rates',
    prompt:
      '**Project step 4 of 4.** Return one row with `registered_players`, `ftd_players`, `repeat_depositors`, `reg_to_ftd_pct`, and `ftd_to_repeat_pct` (rates as 100 * next/prev, rounded to 2 decimals). Same definitions as steps 1–3.',
    difficulty: 3,
    orderSensitive: false,
    tags: ['domain', 'igaming', 'project'],
    pg: `WITH registered AS (
  SELECT COUNT(*)::bigint AS n FROM players WHERE NOT is_self_excluded
),
ftds AS (
  SELECT COUNT(DISTINCT p.player_id)::bigint AS n
  FROM players p
  JOIN deposits d ON d.player_id = p.player_id
  WHERE NOT p.is_self_excluded AND d.is_first_deposit AND d.status = 'completed'
),
repeats AS (
  SELECT COUNT(DISTINCT p.player_id)::bigint AS n
  FROM players p
  JOIN deposits d1 ON d1.player_id = p.player_id AND d1.is_first_deposit AND d1.status = 'completed'
  JOIN deposits d2 ON d2.player_id = p.player_id AND d2.status = 'completed' AND NOT d2.is_first_deposit
  WHERE NOT p.is_self_excluded
)
SELECT r.n AS registered_players,
       f.n AS ftd_players,
       x.n AS repeat_depositors,
       ROUND(100.0 * f.n / NULLIF(r.n, 0), 2) AS reg_to_ftd_pct,
       ROUND(100.0 * x.n / NULLIF(f.n, 0), 2) AS ftd_to_repeat_pct
FROM registered r, ftds f, repeats x;`,
    ch: `WITH registered AS (
  SELECT count() AS n FROM players WHERE is_self_excluded = 0
),
ftds AS (
  SELECT uniqExact(p.player_id) AS n
  FROM players p
  INNER JOIN deposits d ON d.player_id = p.player_id
  WHERE p.is_self_excluded = 0 AND d.is_first_deposit = 1 AND d.status = 'completed'
),
repeats AS (
  SELECT uniqExact(p.player_id) AS n
  FROM players p
  INNER JOIN deposits d1 ON d1.player_id = p.player_id AND d1.is_first_deposit = 1 AND d1.status = 'completed'
  INNER JOIN deposits d2 ON d2.player_id = p.player_id AND d2.status = 'completed' AND d2.is_first_deposit = 0
  WHERE p.is_self_excluded = 0
)
SELECT r.n AS registered_players,
       f.n AS ftd_players,
       x.n AS repeat_depositors,
       round(100.0 * f.n / nullIf(r.n, 0), 2) AS reg_to_ftd_pct,
       round(100.0 * x.n / nullIf(f.n, 0), 2) AS ftd_to_repeat_pct
FROM registered r, ftds f, repeats x;`,
  });

  // --- A/B project ---
  const abRoot = join(content, 'domains', 'domain-igaming', 'proj-igaming-ab-bonus');
  await writeProjectOverview(
    abRoot,
    'proj-igaming-ab-bonus',
    'ab-test-sql',
    'Welcome bonus A/B readout',
    `# Welcome bonus A/B readout

## Case study

CRM ran experiment **\`welcome_bonus_v2\`**: FTD players were assigned \`control\` or \`treatment\` welcome offers. Product asks:

> *Did treatment raise repeat-deposit conversion enough to ship?*

Use \`igaming\` (\`ab_assignments\`, \`deposits\`).

Definitions:

- **Assigned player** — row in \`ab_assignments\` with \`experiment_id = 'welcome_bonus_v2'\`
- **Repeat depositor** — assigned player with ≥1 **completed** deposit after \`assigned_at\` that is not the first-deposit flag row (any later completed deposit after assignment)
- **Conversion** — repeat depositors / assigned players

## Steps

| # | Task ID | Output |
| --- | --- | --- |
| 1 | \`proj-igaming-ab-bonus-s1\` | Assignment balance |
| 2 | \`proj-igaming-ab-bonus-s2\` | Conversion by variant |
| 3 | \`proj-igaming-ab-bonus-s3\` | Deposit amount per assigned player |
| 4 | \`proj-igaming-ab-bonus-s4\` | Absolute and relative conversion lift |

## Written conclusion (rubric)

Pick **Ship**, **Investigate SRM first**, or **Keep running**, consistent with steps 1–4. Quote balance, conversion, deposit ARPU-style metric, one validity threat, and a next step.
`,
    [
      'Check sample ratio before reading lift',
      'Count deposits after assigned_at only',
    ],
  );

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-ab-bonus-s1'),
    id: 'proj-igaming-ab-bonus-s1',
    skill: 'ab-test-sql',
    title: 'Bonus A/B step 1: assignment balance',
    prompt:
      '**Project step 1 of 4 — welcome_bonus_v2.** Per variant return `variant`, `assigned`, and `share_pct` (100 * assigned / total, 2 decimals).',
    difficulty: 2,
    orderSensitive: false,
    tags: ['domain', 'igaming', 'ab', 'project'],
    competencies: ['sql', 'product-sense'],
    pg: `SELECT
  variant,
  count(*)::bigint AS assigned,
  round(100.0 * count(*) / sum(count(*)) OVER (), 2) AS share_pct
FROM ab_assignments
WHERE experiment_id = 'welcome_bonus_v2'
GROUP BY variant
ORDER BY variant;`,
    ch: `SELECT
  variant,
  count() AS assigned,
  round(100.0 * count() / sum(count()) OVER (), 2) AS share_pct
FROM ab_assignments
WHERE experiment_id = 'welcome_bonus_v2'
GROUP BY variant
ORDER BY variant;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-ab-bonus-s2'),
    id: 'proj-igaming-ab-bonus-s2',
    skill: 'ab-test-sql',
    title: 'Bonus A/B step 2: conversion',
    prompt:
      '**Project step 2 of 4.** For each variant of \`welcome_bonus_v2\` return `variant`, `assigned`, `repeaters` (assigned players with a completed deposit after \`assigned_at\`), and `conversion_pct` (2 decimals).',
    difficulty: 3,
    orderSensitive: false,
    tags: ['domain', 'igaming', 'ab', 'project'],
    competencies: ['sql', 'product-sense'],
    pg: `WITH repeaters AS (
  SELECT DISTINCT a.player_id
  FROM ab_assignments a
  JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
)
SELECT
  a.variant,
  count(*)::bigint AS assigned,
  count(*) FILTER (WHERE r.player_id IS NOT NULL)::bigint AS repeaters,
  round(100.0 * count(*) FILTER (WHERE r.player_id IS NOT NULL) / count(*), 2) AS conversion_pct
FROM ab_assignments a
LEFT JOIN repeaters r ON r.player_id = a.player_id
WHERE a.experiment_id = 'welcome_bonus_v2'
GROUP BY a.variant
ORDER BY a.variant;`,
    ch: `WITH repeaters AS (
  SELECT DISTINCT a.player_id
  FROM ab_assignments a
  INNER JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
)
SELECT
  a.variant,
  count() AS assigned,
  countIf(r.player_id IS NOT NULL) AS repeaters,
  round(100.0 * countIf(r.player_id IS NOT NULL) / count(), 2) AS conversion_pct
FROM ab_assignments a
LEFT JOIN repeaters r ON r.player_id = a.player_id
WHERE a.experiment_id = 'welcome_bonus_v2'
GROUP BY a.variant
ORDER BY a.variant;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-ab-bonus-s3'),
    id: 'proj-igaming-ab-bonus-s3',
    skill: 'ab-test-sql',
    title: 'Bonus A/B step 3: deposit value',
    prompt:
      '**Project step 3 of 4.** Per variant return `variant`, `assigned`, `deposit_usd` (sum of completed deposit amounts after assignment), and `deposit_per_assigned` (deposit_usd / assigned, 4 decimals).',
    difficulty: 3,
    orderSensitive: false,
    tags: ['domain', 'igaming', 'ab', 'project'],
    competencies: ['sql', 'product-sense'],
    pg: `WITH assigned AS (
  SELECT variant, count(*) AS assigned
  FROM ab_assignments
  WHERE experiment_id = 'welcome_bonus_v2'
  GROUP BY variant
),
dep AS (
  SELECT a.variant, sum(d.amount_usd) AS deposit_usd
  FROM ab_assignments a
  JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
  GROUP BY a.variant
)
SELECT s.variant,
       s.assigned::bigint AS assigned,
       d.deposit_usd,
       round(d.deposit_usd / s.assigned, 4) AS deposit_per_assigned
FROM assigned s
JOIN dep d ON d.variant = s.variant
ORDER BY s.variant;`,
    ch: `WITH assigned AS (
  SELECT variant, count() AS assigned
  FROM ab_assignments
  WHERE experiment_id = 'welcome_bonus_v2'
  GROUP BY variant
),
dep AS (
  SELECT a.variant, sum(d.amount_usd) AS deposit_usd
  FROM ab_assignments a
  INNER JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
  GROUP BY a.variant
)
SELECT s.variant,
       s.assigned AS assigned,
       d.deposit_usd,
       round(d.deposit_usd / s.assigned, 4) AS deposit_per_assigned
FROM assigned s
INNER JOIN dep d ON d.variant = s.variant
ORDER BY s.variant;`,
  });

  await writeSqlKata({
    dir: join(content, 'domains', 'domain-igaming', 'proj-igaming-ab-bonus-s4'),
    id: 'proj-igaming-ab-bonus-s4',
    skill: 'ab-test-sql',
    title: 'Bonus A/B step 4: lift',
    prompt:
      '**Project step 4 of 4.** Return one row: `control_pct`, `treatment_pct`, `abs_lift_pp`, `rel_lift_pct` for repeat-deposit conversion after assignment (2 decimals). Same repeater definition as step 2.',
    difficulty: 3,
    orderSensitive: false,
    checkMode: 'resultset',
    tags: ['domain', 'igaming', 'ab', 'project'],
    competencies: ['sql', 'product-sense'],
    pg: `WITH repeaters AS (
  SELECT DISTINCT a.player_id
  FROM ab_assignments a
  JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
),
rates AS (
  SELECT
    a.variant,
    100.0 * count(*) FILTER (WHERE r.player_id IS NOT NULL) / count(*) AS pct
  FROM ab_assignments a
  LEFT JOIN repeaters r ON r.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
  GROUP BY a.variant
),
pivoted AS (
  SELECT
    max(pct) FILTER (WHERE variant = 'control') AS c_pct,
    max(pct) FILTER (WHERE variant = 'treatment') AS t_pct
  FROM rates
)
SELECT
  round(c_pct, 2) AS control_pct,
  round(t_pct, 2) AS treatment_pct,
  round(t_pct - c_pct, 2) AS abs_lift_pp,
  round(100.0 * (t_pct - c_pct) / nullif(c_pct, 0), 2) AS rel_lift_pct
FROM pivoted;`,
    ch: `WITH repeaters AS (
  SELECT DISTINCT a.player_id
  FROM ab_assignments a
  INNER JOIN deposits d ON d.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
    AND d.status = 'completed'
    AND d.deposited_at > a.assigned_at
),
rates AS (
  SELECT
    a.variant,
    100.0 * countIf(r.player_id IS NOT NULL) / count() AS pct
  FROM ab_assignments a
  LEFT JOIN repeaters r ON r.player_id = a.player_id
  WHERE a.experiment_id = 'welcome_bonus_v2'
  GROUP BY a.variant
),
pivoted AS (
  SELECT
    maxIf(pct, variant = 'control') AS c_pct,
    maxIf(pct, variant = 'treatment') AS t_pct
  FROM rates
)
SELECT
  round(c_pct, 2) AS control_pct,
  round(t_pct, 2) AS treatment_pct,
  round(t_pct - c_pct, 2) AS abs_lift_pp,
  round(100.0 * (t_pct - c_pct) / nullIf(c_pct, 0), 2) AS rel_lift_pct
FROM pivoted;`,
  });

  console.log('Wrote iGaming depth metrics, skills, projects');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
