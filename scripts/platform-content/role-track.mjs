#!/usr/bin/env node
/**
 * Wave-2 role track extras: craft + capstone exams for BI/Data/Marketing/Financial,
 * plus one shared spreadsheets block exam. Run:
 *   node scripts/platform-content/role-track.mjs
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeMock, writeQuiz } from './fs-utils.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const content = join(here, '../../content');

function quizTask(id, skill, title, prompt, answer, wrong, explanation, competencies, roles) {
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

const roles = [
  {
    slug: 'bi',
    skill: 'role-bi',
    title: 'BI',
    competency: 'business-intelligence',
    craft: [
      [
        'KPI owner',
        'Before publishing a KPI, confirm:',
        'Definition, owner, and refresh cadence',
        ['Only the chart color', 'That SQL has no comments'],
        'Ambiguous KPIs create conflicting stakeholder stories.',
      ],
      [
        'Grain',
        'A dashboard mixes daily and monthly facts without labels — next step:',
        'Normalize grain and label periods explicitly',
        ['Hide the monthly cards', 'Average the two grains'],
        'Mixed grains silently distort comparisons.',
      ],
      [
        'Self-serve',
        'Self-serve BI works best when:',
        'Certified metrics and clear dimensions exist',
        ['Every raw table is exposed', 'Access is unrestricted to PII'],
        'Governance plus good models beats dumping warehouse tables.',
      ],
      [
        'Stakeholder ask',
        'A VP wants “more dashboards” — clarify:',
        'The decision each view must support',
        ['How many tabs to add', 'Which font to use'],
        'Start from decisions, not from chart inventory.',
      ],
      [
        'Data quality',
        'A trusted report and an ad-hoc query disagree — you should:',
        'Trace definitions and freshness before declaring a winner',
        ['Always trust the ad-hoc query', 'Delete the report'],
        'Definition and latency mismatches are common root causes.',
      ],
    ],
    capstoneRefs: [
      'role-bi-quiz-001',
      'role-bi-quiz-015',
      'role-bi-case-004',
      'role-bi-case-005',
      'role-bi-quiz-029',
    ],
  },
  {
    slug: 'data',
    skill: 'role-data',
    title: 'Data',
    competency: 'data-quality',
    craft: [
      [
        'Nulls',
        'Before averaging a metric with many nulls, first:',
        'Decide whether nulls are missing, zero, or out of population',
        ['Fill with the mean silently', 'Drop the column always'],
        'Null semantics change both numerator and denominator.',
      ],
      [
        'Duplicate keys',
        'Joining on a non-unique key usually:',
        'Inflates row counts and breaks aggregates',
        ['Improves accuracy', 'Removes bias'],
        'Validate uniqueness on the lookup side before merging.',
      ],
      [
        'Definition drift',
        'Two teams report different “active users” — next step:',
        'Align on event, window, and eligibility rules',
        ['Pick the larger number', 'Average both'],
        'Shared definitions beat competing dashboards.',
      ],
      [
        'Pipeline check',
        'A sudden drop in a KPI often needs:',
        'Instrumentation and pipeline health checks first',
        ['An immediate product change', 'Ignoring yesterday'],
        'Data incidents masquerade as business changes.',
      ],
      [
        'Document',
        'A reusable transform should include:',
        'Assumptions, grain, and known caveats',
        ['Only the SQL file name', 'Private Slack lore'],
        'Future you (and reviewers) need the contract written down.',
      ],
    ],
    capstoneRefs: [
      'role-data-quiz-001',
      'role-data-quiz-015',
      'role-data-case-004',
      'role-data-case-005',
      'role-data-quiz-029',
    ],
  },
  {
    slug: 'marketing',
    skill: 'role-marketing',
    title: 'Marketing',
    competency: 'marketing-analytics',
    craft: [
      [
        'Attribution',
        'Last-click attribution tends to:',
        'Over-credit bottom-funnel channels',
        ['Ignore conversion entirely', 'Measure brand perfectly'],
        'Choose models that match the decision you need.',
      ],
      [
        'CAC',
        'CAC should divide spend by:',
        'Acquired customers in a defined window',
        ['All site visitors', 'Only retained users forever'],
        'State spend scope and acquisition definition.',
      ],
      [
        'Incrementality',
        'A channel test should estimate:',
        'Lift versus a credible counterfactual',
        ['Only click volume', 'Creative length alone'],
        'Incrementality answers whether spend caused outcomes.',
      ],
      [
        'Mix shift',
        'Overall conversion rises but paid search falls — next:',
        'Segment by channel and cohort before celebrating',
        ['Scale all spend equally', 'Ignore paid search'],
        'Mix shifts hide regressions in important segments.',
      ],
      [
        'Creative test',
        'Before reading lift, verify:',
        'Assignment balance and logging integrity',
        ['Only the p-value', 'Font contrast'],
        'Broken randomization invalidates creative readouts.',
      ],
    ],
    capstoneRefs: [
      'role-marketing-quiz-001',
      'role-marketing-quiz-015',
      'role-marketing-case-004',
      'role-marketing-case-005',
      'role-marketing-quiz-029',
    ],
  },
  {
    slug: 'financial',
    skill: 'role-financial',
    title: 'Financial',
    competency: 'financial-analysis',
    craft: [
      [
        'Variance',
        'A revenue miss versus plan should separate:',
        'Volume, price/mix, and one-offs',
        ['Only the total gap', 'Headcount alone'],
        'Drivers make the variance actionable.',
      ],
      [
        'Unit economics',
        'Contribution margin needs:',
        'Revenue minus variable costs at a clear unit grain',
        ['Only GAAP net income', 'Marketing brand spend only'],
        'State the unit and which costs are variable.',
      ],
      [
        'Forecast',
        'A forecast update should document:',
        'Drivers, assumptions, and uncertainty ranges',
        ['A single point with no narrative', 'Only last month’s actuals'],
        'Stakeholders need the story behind the number.',
      ],
      [
        'Cohort LTV',
        'Comparing LTV across cohorts requires:',
        'Aligned windows and retention definitions',
        ['Mixing incomplete and mature cohorts blindly', 'Ignoring discounts'],
        'Apples-to-apples windows avoid false conclusions.',
      ],
      [
        'Tradeoff',
        'Cutting support to hit margin may:',
        'Hurt retention and long-run revenue',
        ['Always improve LTV', 'Have no second-order effects'],
        'Call out second-order risks explicitly.',
      ],
    ],
    capstoneRefs: [
      'role-financial-quiz-001',
      'role-financial-quiz-015',
      'role-financial-case-004',
      'role-financial-case-005',
      'role-financial-quiz-029',
    ],
  },
];

const spreadsheetsBank = [
  [
    'Absolute ref',
    'To keep a tax rate fixed while filling a column, use:',
    'An absolute reference like $B$1',
    ['Only relative A1 everywhere', 'CONCAT on the rate'],
    'Absolute refs freeze inputs that should not shift with fill.',
  ],
  [
    'SUMIF',
    'SUMIF is best when you need:',
    'A conditional sum over a range with one criterion',
    ['A multi-condition array without helpers', 'A SQL window'],
    'Prefer SUMIFS when criteria multiply.',
  ],
  [
    'VLOOKUP limit',
    'Classic VLOOKUP looks up:',
    'To the right of the key column in the range',
    ['Any column to the left freely', 'Across workbooks only'],
    'XLOOKUP/INDEX-MATCH are more flexible for left lookups.',
  ],
  [
    'Pivot grain',
    'A pivot that double-counts usually means:',
    'The source grain is finer than the key you think',
    ['The chart theme is wrong', 'Filters are empty'],
    'Inspect uniqueness before aggregating.',
  ],
  [
    'Circular',
    'A circular reference typically:',
    'Breaks calculation until the loop is resolved',
    ['Speeds recalculation', 'Is required for SUM'],
    'Find the loop or use iterative calc intentionally.',
  ],
];

async function writeCraftExam(role) {
  const quizIds = [];
  for (let i = 0; i < role.craft.length; i++) {
    const [title, prompt, answer, wrong, explanation] = role.craft[i];
    const id = `path-${role.slug}-exam-craft-q${String(i + 1).padStart(2, '0')}`;
    quizIds.push(id);
    await writeQuiz(
      join(content, 'roles', role.slug, id),
      quizTask(
        id,
        role.skill,
        `craft exam: ${title}`,
        prompt,
        answer,
        wrong,
        explanation,
        [role.competency],
        [role.slug],
      ),
    );
  }
  const mockId = `path-${role.slug}-exam-craft`;
  await writeMock(join(content, 'roles', role.slug, mockId), {
    id: mockId,
    skill: role.skill,
    kind: 'mock',
    difficulty: 3,
    title: `${role.title} track · craft block exam`,
    prompt: `Timed block exit test (${quizIds.length} questions). Pass with at least 70%. Review mistakes and retry if needed.`,
    minutes: 25,
    refs: quizIds,
    competencies: [role.competency],
    roles: [role.slug],
    tags: ['path-exam', 'block-assessment'],
  });
  console.log(`exam ${mockId}: ${quizIds.length} questions`);
}

async function writeCapstone(role) {
  const id = `path-${role.slug}-exam-capstone`;
  await writeMock(join(content, 'roles', role.slug, id), {
    id,
    skill: role.skill,
    kind: 'mock',
    difficulty: 4,
    title: `${role.title} track · Capstone mock`,
    prompt: `Capstone mock interview. Complete the linked ${role.slug} cases under time pressure. Pass with at least 70%.`,
    minutes: 40,
    refs: role.capstoneRefs,
    competencies: [role.competency],
    roles: [role.slug],
    tags: ['path-exam', 'capstone'],
  });
  console.log(`exam ${id}`);
}

async function writeSpreadsheetsExam() {
  const quizIds = [];
  const skill = 'excel-basics';
  for (let i = 0; i < spreadsheetsBank.length; i++) {
    const [title, prompt, answer, wrong, explanation] = spreadsheetsBank[i];
    const id = `path-shared-exam-spreadsheets-q${String(i + 1).padStart(2, '0')}`;
    quizIds.push(id);
    await writeQuiz(
      join(content, 'excel', 'excel-basics', id),
      quizTask(
        id,
        skill,
        `spreadsheets exam: ${title}`,
        prompt,
        answer,
        wrong,
        explanation,
        ['spreadsheets'],
        ['bi', 'financial'],
      ),
    );
  }
  const mockId = 'path-shared-exam-spreadsheets';
  await writeMock(join(content, 'excel', 'excel-basics', mockId), {
    id: mockId,
    skill,
    kind: 'mock',
    difficulty: 3,
    title: 'Shared track · Spreadsheets block exam',
    prompt: `Timed block exit test (${quizIds.length} questions). Pass with at least 70%. Review mistakes and retry if needed.`,
    minutes: 25,
    refs: quizIds,
    competencies: ['spreadsheets'],
    roles: ['bi', 'financial'],
    tags: ['path-exam', 'block-assessment'],
  });
  console.log(`exam ${mockId}: ${quizIds.length} questions`);
}

async function main() {
  for (const role of roles) {
    await writeCraftExam(role);
    await writeCapstone(role);
  }
  await writeSpreadsheetsExam();
  console.log('role-track content written');
}

await main();
