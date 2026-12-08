#!/usr/bin/env node
/**
 * Generates Product Analyst track extras: block exams, stats gap-fill skills,
 * metrics-fundamentals skill. Run: node scripts/platform-content/product-track.mjs
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import {
  numbered,
  writeKata,
  writeMock,
  writeQuiz,
  writeText,
  writeYaml,
  yaml,
} from './fs-utils.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const content = join(here, '../../content');

function quizTask(id, skill, title, prompt, answer, wrong, explanation, competencies, roles = ['product']) {
  return {
    id,
    skill,
    kind: 'quiz',
    difficulty: 2,
    title,
    prompt,
    answer,
    wrong,
    explanation,
    competencies,
    roles,
    tags: ['path-exam'],
  };
}

const examBanks = {
  sql: [
    ['Primary grain', 'A funnel count should usually be:', 'Distinct users at each step', ['Row counts of events', 'Distinct sessions only at the last step'], 'Funnels track entities progressing through steps; duplicate event rows inflate drop-off.'],
    ['JOIN choice', 'To keep all users and attach optional orders, use:', 'LEFT JOIN from users to orders', ['INNER JOIN only', 'CROSS JOIN'], 'LEFT JOIN preserves users without matching orders.'],
    ['CTE purpose', 'A CTE is most useful when you need to:', 'Name an intermediate result for clarity and reuse', ['Replace indexes', 'Force a nested loop'], 'CTEs document intermediate logic without repeating subqueries.'],
    ['Window ranking', 'ROW_NUMBER vs RANK for top-N with ties:', 'ROW_NUMBER assigns unique ranks; RANK shares ties and skips', ['They are identical', 'RANK never skips'], 'Choose based on whether ties should share place.'],
    ['Retention', 'D7 retention denominator is usually:', 'Users who could have returned by day 7', ['All historical users ever', 'Only users active on day 7'], 'Eligibility windows avoid undercounting recent cohorts.'],
  ],
  python: [
    ['Series filter', 'Before reducing a column, you should:', 'Inspect nulls and dtypes, then filter the population', ['Always fillna(0) first', 'Sort alphabetically'], 'Silent type issues and nulls change the population of a statistic.'],
    ['Groupby grain', 'groupby(key).agg(...) returns:', 'One row per key', ['One row per original row', 'A scalar only'], 'Aggregation reduces to the group key grain.'],
    ['Merge check', 'Before merging, verify:', 'Key uniqueness on the lookup side', ['That both frames are sorted', 'Identical column counts'], 'Non-unique keys explode the detail table.'],
    ['Transform vs agg', 'transform returns:', 'A value aligned to each original row', ['One row per group', 'A pivoted matrix'], 'transform broadcasts group stats back to rows.'],
    ['SEM', 'Standard error of the mean scales with:', 's / sqrt(n)', ['s * n', 's^2'], 'More independent observations shrink mean uncertainty.'],
    ['Group fillna', 'Fill missing amounts while preserving segment structure:', 'Fill with each segment median via groupby.transform', ['Always fill with the global mean', 'Drop every row with any null first'], 'A group-wise fill keeps within-segment levels that a global constant erases.'],
    ['Wide to long', 'Four quarterly revenue columns must become quarter-value rows:', 'melt with the entity id as id_vars', ['pivot_table without aggregation', 'concat along columns'], 'melt moves column labels into a variable column; concat stacks whole frames.'],
    ['Resample vs period group', 'Daily events need calendar-week totals including quiet days:', 'Set a DatetimeIndex and resample to weeks', ['groupby period labels alone without reindexing empty weeks', 'rolling(7) on unsorted rows'], 'resample fills the calendar; entity shift needs sort by entity and time first.'],
  ],
  // Statistics exam expanded in practical-stats-exams.mjs — keep a short bank here
  // only if this file is run alone; prefer node scripts/platform-content/practical-stats-exams.mjs
  statistics: [
    ['Parameter vs statistic', 'A population mean is a:', 'Parameter', ['Statistic', 'P-value'], 'Parameters describe populations; statistics are computed from samples.'],
    ['Distribution shape', 'A right-skewed revenue distribution often has:', 'Mean greater than median', ['Mean equal median', 'Mean less than median'], 'A long right tail pulls the mean upward.'],
    ['Sampling', 'Independent random sampling reduces:', 'Variance of estimators as n grows', ['All bias automatically', 'Need for a hypothesis'], 'More i.i.d. samples improve precision, not necessarily unbiasedness.'],
    ['CI meaning', 'A 95% CI procedure promises:', 'Long-run coverage of the parameter under its assumptions', ['95% probability the parameter is random', 'Practical importance'], 'Coverage is a property of the procedure over repeated samples.'],
    ['Hypothesis test', 'A small p-value means:', 'Data are surprising under the null model', ['The alternative is true', 'Effect size is large'], 'P-values quantify extremeness under H0, not effect magnitude.'],
  ],
  'metrics-ab': [
    ['Activation', 'Activation should measure:', 'First value-delivering action', ['Any login', 'Ad impression'], 'Activation ties to experienced product value.'],
    ['North Star', 'A North Star metric should:', 'Capture delivered value and correlate with retention/revenue', ['Maximize vanity volume', 'Change weekly'], 'It guides product growth without gaming.'],
    ['Assignment', 'Before analyzing lift, verify:', 'Assignment balance and logging integrity', ['Only the p-value', 'Dashboard colors'], 'Broken randomization invalidates the contrast.'],
    ['SRM', 'Sample ratio mismatch suggests:', 'Assignment or logging problems', ['A successful experiment', 'Higher power'], 'Investigate instrumentation before declaring winners.'],
    ['Guardrails', 'Alongside the primary metric, report:', 'Guardrail metrics and absolute baselines', ['Only relative lift', 'Only screenshots'], 'Guardrails catch harmful side effects.'],
  ],
  visualization: [
    ['Chart choice', 'Comparing shares of a whole fits:', 'A bar of proportions or stacked bar with care', ['A dual-axis line by default', 'A pie with 20 slices'], 'Bars make magnitudes easier to compare than many pie slices.'],
    ['Dashboard', 'A decision dashboard should lead with:', 'The decision question and primary metric', ['Every raw table', 'Decorative gauges'], 'Start from the decision, not from available charts.'],
    ['Encoding', 'Position on a common scale is generally:', 'More accurate than angle or area alone', ['Worse than 3D depth', 'Only for maps'], 'Aligned position supports precise comparisons.'],
    ['Time series', 'For irregular event times, prefer:', 'Aggregating to a stable period before plotting', ['Connecting raw timestamps blindly', 'Sorting by value'], 'Stable periods avoid misleading gaps.'],
    ['Story', 'A good analytic story ends with:', 'A recommended action and uncertainty', ['Only a chart dump', 'Unlabeled axes'], 'Decision-makers need the ask, not just visuals.'],
    ['Big Idea', 'Before building slides, write:', 'One Big Idea sentence naming the point and the stake', ['Every exploratory cut you tried', 'Only axis titles'], 'A crisp Big Idea anchors the explanatory story.'],
    ['Emphasis', 'Eight equally bright series hide the finding. Prefer:', 'Greying context and accenting one focal series', ['Adding a second y-axis', 'A 3D pie'], 'One preattentive contrast directs attention.'],
    ['Slopegraph', 'Before/after across many product lines fits:', 'A slopegraph or paired endpoints per line', ['A twenty-slice pie', 'Dual-axis dollars and rates'], 'Paired change is clearer than crowded grouped bars.'],
  ],
  craft: [
    ['Prioritization', 'When two features tie on impact, prefer the one with:', 'Clearer measurement and faster learning', ['Larger engineering estimate', 'More stakeholder emails'], 'Learning speed compounds product judgment.'],
    ['Segment', 'A metric rises overall but falls for new users — next step:', 'Segment by tenure before declaring success', ['Ship immediately', 'Ignore new users'], 'Mix shifts often hide regressions.'],
    ['Proxy metric', 'A proxy is dangerous when:', 'It can improve without delivering user value', ['It is easy to compute', 'It is used in an A/B test'], 'Goodhart risk: optimizing the proxy breaks the goal.'],
    ['Tradeoff', 'Raising paywall conversion while retention falls suggests:', 'Short-term revenue may hurt long-term value', ['Always ship the paywall', 'Ignore retention'], 'State the tradeoff explicitly for PMs.'],
    ['Hypothesis', 'A strong product hypothesis names:', 'User, change, metric and expected direction', ['Only a feature name', 'A vague hope'], 'Testable hypotheses make analysis decisive.'],
  ],
};

async function writeExam(block, rows) {
  const skill = 'role-product';
  const quizIds = [];
  for (let i = 0; i < rows.length; i++) {
    const [title, prompt, answer, wrong, explanation] = rows[i];
    const id = `path-product-exam-${block}-q${String(i + 1).padStart(2, '0')}`;
    quizIds.push(id);
    const t = quizTask(
      id,
      skill,
      `${block} exam: ${title}`,
      prompt,
      answer,
      wrong,
      explanation,
      block === 'python'
        ? ['python']
        : block === 'statistics'
          ? ['statistics']
          : block === 'metrics-ab'
            ? ['experimentation', 'product-sense']
            : ['product-sense'],
    );
    await writeQuiz(join(content, 'roles/product', id), t);
  }
  const mockId = `path-product-exam-${block === 'metrics-ab' ? 'metrics-ab' : block}`;
  // craft -> path-product-exam-craft; capstone handled separately
  const finalId =
    block === 'craft'
      ? 'path-product-exam-craft'
      : block === 'metrics-ab'
        ? 'path-product-exam-metrics-ab'
        : `path-product-exam-${block}`;
  await writeMock(join(content, 'roles/product', finalId), {
    id: finalId,
    skill,
    kind: 'mock',
    difficulty: 3,
    title: `Product track · ${block} block exam`,
    prompt: `Timed block exit test (${rows.length} questions). Pass with at least 70%. Review mistakes and retry if needed.`,
    minutes: 25,
    refs: quizIds,
    competencies: ['product-sense'],
    roles: ['product'],
    tags: ['path-exam', 'block-assessment'],
  });
  console.log(`exam ${finalId}: ${quizIds.length} questions`);
}

// Capstone reuses existing mock questions via a dedicated wrapper mock
async function writeCapstone() {
  const id = 'path-product-exam-capstone';
  await writeMock(join(content, 'roles/product', id), {
    id,
    skill: 'role-product',
    kind: 'mock',
    difficulty: 4,
    title: 'Product track · Capstone mock',
    prompt:
      'Capstone mock interview. Complete the linked product cases under time pressure. Pass with at least 70%.',
    minutes: 40,
    refs: [
      'role-product-quiz-001',
      'role-product-quiz-015',
      'role-product-case-004',
      'role-product-case-005',
      'role-product-quiz-029',
    ],
    competencies: ['product-sense'],
    roles: ['product'],
    tags: ['path-exam', 'capstone'],
  });
  console.log(`exam ${id}`);
}

const distributionsCards = [
  ['Normal heuristic', 'When is a sample mean approximately normal?', 'When observations are i.i.d. and n is large enough for the CLT', ['Always for n=5', 'Only for binary data'], 'The central limit theorem approximates the sampling distribution of means.'],
  ['Bernoulli', 'A conversion indicator is modeled as:', 'Bernoulli / Binomial counts', ['Poisson arrivals only', 'Uniform continuous'], 'Binary outcomes map to Bernoulli trials.'],
  ['Heavy tails', 'Heavy-tailed spend often needs:', 'Robust summaries or transformations', ['Only the mean', 'Dropping all zeros'], 'Means are unstable under heavy tails.'],
  ['Sampling frame', 'Bias appears when:', 'The sampled frame differs systematically from the target population', ['n is large', 'Variance is low'], 'Coverage bias is not cured by sample size.'],
  ['Variance vs bias', 'Collecting more i.i.d. samples mainly reduces:', 'Variance', ['Bias from a broken instrument', 'Confounding'], 'Precision improves; systematic error remains.'],
  ['Stratified sample', 'Stratification helps when:', 'Groups differ and you need representation of each', ['All units are identical', 'You want convenience samples'], 'Strata control allocation across important segments.'],
  ['Bootstrap idea', 'Bootstrapping estimates uncertainty by:', 'Resampling observed units and recomputing the statistic', ['Adding random noise to the parameter', 'Ignoring dependence'], 'The empirical sampling distribution approximates variability.'],
  ['Law of large numbers', 'As n grows, sample averages:', 'Concentrate around the expected value', ['Converge to zero', 'Become unbiased for any estimator'], 'Averages stabilize around their expectation.'],
  ['Discrete support', 'Counts of daily messages are:', 'Nonnegative discrete', ['Continuous on the real line', 'Always normal'], 'Choose distributions that match support.'],
  ['Mixture', 'A spike at zero with a continuous positive tail suggests:', 'A point mass at zero plus a continuous model for spenders', ['A single normal fit', 'Drop zeros always'], 'Zero-inflated outcomes need mixture thinking.'],
];

const hypothesisCards = [
  ['Null hypothesis', 'H0 typically states:', 'No effect / no difference of interest', ['The feature is good', 'P < 0.05'], 'Tests evaluate evidence against a null model.'],
  ['Type I error', 'Rejecting a true null is a:', 'Type I error (false positive)', ['Type II error', 'Bias'], 'α controls the long-run false positive rate under H0.'],
  ['Type II error', 'Failing to reject a false null is a:', 'Type II error (false negative)', ['Type I error', 'SRM'], 'Power = 1 − β.'],
  ['Two-sided test', 'Use two-sided tests when:', 'Deviations in either direction matter', ['Only uplifts matter and downs are impossible', 'n is small'], 'Pre-commit to the alternative family.'],
  ['CI and test', 'A 95% CI excluding 0 roughly matches:', 'A two-sided test at α = 0.05 for the same estimand', ['Proof of practical importance', 'Bayesian posterior odds'], 'Duality links intervals and tests under shared assumptions.'],
  ['Multiple testing', 'Many comparisons inflate:', 'Family-wise false positives', ['Only Type II errors', 'Randomization quality'], 'Adjust or pre-register primary endpoints.'],
  ['Practical significance', 'Statistical significance without a meaningful effect size means:', 'Detectability, not necessarily a ship decision', ['Always ship', 'Always kill'], 'Compare intervals to decision thresholds.'],
  ['Paired data', 'Before/after on the same users favors:', 'Analyzing within-user differences', ['Pooled unpaired t only', 'Ignoring correlation'], 'Pairing removes stable user effects.'],
  ['Assumptions', 'Most textbook CIs assume:', 'Independence (or a stated dependence model)', ['Perfect normality of raw data always', 'No need for eligibility windows'], 'State dependence and eligibility explicitly.'],
  ['One-sided risk', 'One-sided tests are risky when:', 'The opposite direction would also change the decision', ['You pre-registered them carefully', 'Power is high'], 'Surprise regressions still matter.'],
];

async function writeStatsSkill(slug, title, description, cards) {
  const dir = join(content, 'statistics', slug);
  await writeText(
    join(dir, 'theory.md'),
    `# ${title}\n\n${description}\n\nWork through the quizzes, then return to the Product Analyst track block exam.\n`,
  );
  for (let i = 0; i < cards.length; i++) {
    const [shortTitle, prompt, answer, wrong, explanation] = cards[i];
    const id = numbered(`st-${slug}`, i);
    await writeQuiz(join(dir, id), {
      id,
      skill: slug,
      kind: 'quiz',
      difficulty: 1 + (i % 4),
      title: `${shortTitle}: next step`,
      prompt,
      answer,
      wrong,
      explanation,
      competencies: ['statistics'],
      roles: [],
    });
  }
  // A few light python checks reused from inference style
  console.log(`skill ${slug}: ${cards.length} quizzes`);
  return { slug, title, description, count: cards.length };
}

async function writeMetricsSkill() {
  const slug = 'metrics-fundamentals';
  const dir = join(content, 'ab-testing', slug);
  const description =
    'Define activation, retention, conversion and North Star metrics so product debates stay measurable.';
  await writeText(
    join(dir, 'theory.md'),
    `# Metrics fundamentals\n\n${description}\n\nUse the Metrics encyclopedia for formulas, then lock vocabulary with these quizzes.\n`,
  );
  const cards = [
    ['DAU', 'Daily active users counts:', 'Distinct users with a qualifying activity that day', ['Page views', 'Installs only'], 'Agree the activity event before comparing DAU.'],
    ['Retention D1', 'D1 retention is:', 'Share of eligible users who return on day 1', ['Users who churn forever', 'Sessions per user'], 'Eligibility and return definition must be explicit.'],
    ['Conversion', 'A conversion rate needs:', 'A clear numerator event and eligible denominator', ['Only a percentage in a slide', 'Revenue alone'], 'Ambiguous denominators break comparisons.'],
    ['Activation', 'Activation differs from signup when:', 'Value requires a later key action', ['They are always identical', 'Ads define value'], 'Measure the value moment, not registration.'],
    ['North Star', 'Pick a North Star that:', 'Reflects delivered value and leading retention/revenue', ['Is easiest to game', 'Ignores user value'], 'Gaming a vanity metric misleads the roadmap.'],
    ['ARPU', 'ARPU divides revenue by:', 'Users in the period (define carefully)', ['Only payers always', 'Page views'], 'State whether ARPU includes non-payers.'],
    ['Churn', 'Logo churn tracks:', 'Accounts that stop being customers', ['Page bounce rate', 'CPU usage'], 'Logo vs revenue churn answer different questions.'],
    ['Stickiness', 'DAU/MAU approximates:', 'How often monthly users show up daily', ['Lifetime spend', 'NPS'], 'Stickiness is engagement frequency, not happiness.'],
    ['Funnel', 'Step conversion should use:', 'Users who reached the previous step', ['All site visitors for every step', 'Only purchasers'], 'Conditional step rates locate the drop-off.'],
    ['Guardrail', 'A guardrail metric protects against:', 'Harmful side effects while optimizing the primary', ['Slower dashboards', 'SQL errors only'], 'Ship decisions need both primary and guardrails.'],
  ];
  for (let i = 0; i < cards.length; i++) {
    const [shortTitle, prompt, answer, wrong, explanation] = cards[i];
    const id = numbered(`exp-${slug}`, i);
    await writeQuiz(join(dir, id), {
      id,
      skill: slug,
      kind: 'quiz',
      difficulty: 1 + (i % 3),
      title: `${shortTitle}: definition`,
      prompt,
      answer,
      wrong,
      explanation,
      competencies: ['experimentation', 'product-sense'],
      roles: ['product'],
      tags: ['metrics'],
    });
  }
  console.log(`skill ${slug}: ${cards.length} quizzes`);
  return { slug, title: 'Metrics fundamentals', description };
}

async function patchTracksYaml(statsSkills, metricsSkill) {
  const trackPath = join(content, 'tracks.yaml');
  let raw = await readFile(trackPath, 'utf8');

  // Insert new statistics skills after inference-basics if missing
  for (const s of statsSkills) {
    if (raw.includes(`slug: ${s.slug}`)) continue;
    const block = `
      - slug: ${s.slug}
        title: ${s.title}
        description: ${s.description}
        theory: ./statistics/${s.slug}/theory.md
        order: ${s.order}
        mastery_kata_count: 5
        hard_difficulty_min: 4
        prerequisites: [${s.prereq}]
`;
    // Place before ab-testing track by appending inside statistics skills — simpler: inject after probability/inference section
    const marker = '  - slug: ab-testing';
    if (!raw.includes(marker)) throw new Error('ab-testing marker missing');
    // Update statistics skill orders in a surgical way: add before ab-testing by finding statistics section end
    raw = raw.replace(
      /(      - slug: inference-basics[\s\S]*?prerequisites:\s*\[[^\]]*\]\n)/,
      `$1${block}`,
    );
  }

  if (!raw.includes(`slug: ${metricsSkill.slug}`)) {
    const block = `
      - slug: ${metricsSkill.slug}
        title: ${metricsSkill.title}
        description: ${metricsSkill.description}
        theory: ./ab-testing/${metricsSkill.slug}/theory.md
        order: 1
        mastery_kata_count: 5
        hard_difficulty_min: 3
        prerequisites: []
`;
    raw = raw.replace(
      /(  - slug: ab-testing\n[\s\S]*?skills:\n)/,
      `$1${block}`,
    );
    // bump ab-design/ab-analysis orders mentally — leave as-is; order conflicts ok if unique enough
  }

  await writeText(trackPath, raw);
}

async function main() {
  for (const [block, rows] of Object.entries(examBanks)) {
    // Expanded stats / modeling / ML exams live in practical-stats-exams.mjs.
    if (block === 'statistics') continue;
    await writeExam(block, rows);
  }
  await writeCapstone();

  // distributions-sampling / hypothesis-confidence / eda / classical-tests now come from
  // stats.mjs via generate.mjs. Statistics block exam is expanded in practical-stats-exams.mjs.
  const metrics = await writeMetricsSkill();
  await patchTracksYaml([], metrics);

  // Keep product.yaml (hand-authored) — do not overwrite from paths.mjs
  console.log('product-track content written (metrics + exams; stats skills via generate.mjs)');
}

await main();
