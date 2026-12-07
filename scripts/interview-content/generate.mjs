#!/usr/bin/env node
/**
 * Generate Learn SQL gap katas + SQL Interview content from the banks.
 * Usage: node scripts/interview-content/generate.mjs
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeQuiz, writeKata, writeMock, writeText } from './fs-utils.mjs';
import { allQuizzes } from './quizzes.mjs';
import { LEARN_GAP_KATAS, LEARN_GAP_THEORY, CLASSIC_EASY } from './katas.mjs';
import {
  CLASSIC_MEDIUM,
  CLASSIC_HARD,
  ANALYTICS_CASES,
} from './katas-more.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');

const SECTION_THEORY = {
  'theory-fundamentals':
    '# Theory — fundamentals\n\nCheat sheet for interview verbal questions: execution order, joins, aggregates, NULLs, and set ops.\n',
  'theory-windows-ctes':
    '# Theory — windows and CTEs\n\nRanking, frames, LAG/LEAD, and recursive CTEs.\n',
  'theory-performance':
    '# Theory — performance\n\nIndexes, sargability, EXPLAIN, joins, and ClickHouse sort keys.\n',
  'theory-design':
    '# Theory — design\n\nNormalization, star schemas, SCD, OLTP vs OLAP.\n',
  'theory-transactions':
    '# Theory — transactions\n\nACID, isolation anomalies, DDL vs DML. (Sandbox is read-only — practice as quizzes.)\n',
  'predict-output':
    '# Predict the output\n\nRead the snippet carefully. Watch for NULLs, join filters, and window frames.\n',
  'classic-easy':
    '# Classic problems — easy\n\nBlind query practice on the `interview` dataset. Technique tags appear after you solve.\n',
  'classic-medium':
    '# Classic problems — medium\n\nTop-N, windows, streaks, pivots, and running aggregates.\n',
  'classic-hard':
    '# Classic problems — hard\n\nGaps/islands, sessionization, recursion, intervals.\n',
  'analytics-cases':
    '# Analytics interview cases\n\nProduct and growth questions on ecommerce / saas / mobile_game.\n',
  mock: '# Mock interviews\n\nTimed sets mixing quizzes and SQL problems. Start a mock from the task page.\n',
};

const SKILL_TO_SECTION = {
  'iv-theory-fundamentals': 'theory-fundamentals',
  'iv-theory-windows-ctes': 'theory-windows-ctes',
  'iv-theory-performance': 'theory-performance',
  'iv-theory-design': 'theory-design',
  'iv-theory-transactions': 'theory-transactions',
  'iv-predict-output': 'predict-output',
  'iv-classic-easy': 'classic-easy',
  'iv-classic-medium': 'classic-medium',
  'iv-classic-hard': 'classic-hard',
  'iv-analytics-cases': 'analytics-cases',
  'iv-mock': 'mock',
};

async function writeLearnGaps() {
  for (const [skill, md] of Object.entries(LEARN_GAP_THEORY)) {
    await writeText(join(root, 'content/sql', skill, 'theory.md'), md);
  }
  for (const kata of LEARN_GAP_KATAS) {
    await writeKata({
      root,
      baseDir: join('content/sql', kata.skill),
      ...kata,
      dialects: kata.dialects ?? ['postgres', 'clickhouse'],
    });
  }
}

async function writeInterviewQuizzes() {
  for (const [section, md] of Object.entries(SECTION_THEORY)) {
    await writeText(
      join(root, 'content/sql-interview', section, 'theory.md'),
      md,
    );
  }
  for (const quiz of allQuizzes()) {
    const section = SKILL_TO_SECTION[quiz.skill];
    if (!section) {
      throw new Error(`Unknown skill for quiz ${quiz.id}: ${quiz.skill}`);
    }
    await writeQuiz({
      root,
      section,
      id: quiz.id,
      skill: quiz.skill,
      difficulty: quiz.difficulty ?? 1,
      title: quiz.title,
      prompt: quiz.prompt,
      tags: quiz.tags ?? [],
      type: quiz.type ?? 'single',
      options: quiz.options,
      correct: quiz.correct,
      explanation: quiz.explanation,
    });
  }
}

async function writeInterviewKatas() {
  const banks = [
    ...CLASSIC_EASY,
    ...CLASSIC_MEDIUM,
    ...CLASSIC_HARD,
    ...ANALYTICS_CASES,
  ];
  for (const kata of banks) {
    const section = SKILL_TO_SECTION[kata.skill];
    await writeKata({
      root,
      baseDir: join('content/sql-interview', section),
      ...kata,
      dialects: kata.dialects ?? ['postgres', 'clickhouse'],
      hiddenVariants: kata.hiddenVariants ?? [`${kata.dataset}_v2`],
    });
  }
}

async function writeMocks() {
  const mocks = [
    {
      id: 'sqli-mock-junior-001',
      title: 'Junior mock — fundamentals',
      difficulty: 2,
      durationMin: 45,
      tasks: [
        'sqli-th-fund-001',
        'sqli-th-fund-003',
        'sqli-pred-001',
        'sqli-classic-easy-001',
        'sqli-classic-easy-003',
        'sqli-classic-easy-004',
      ],
      prompt:
        '45-minute junior mock: 3 quizzes + 3 easy query problems. No hints during the attempt.',
    },
    {
      id: 'sqli-mock-junior-002',
      title: 'Junior mock — joins & NULLs',
      difficulty: 2,
      durationMin: 40,
      tasks: [
        'sqli-th-fund-005',
        'sqli-th-fund-008',
        'sqli-pred-003',
        'sqli-classic-easy-002',
        'sqli-classic-easy-005',
      ],
      prompt: '40-minute set focused on joins and NULL reasoning.',
    },
    {
      id: 'sqli-mock-middle-001',
      title: 'Middle mock — windows',
      difficulty: 3,
      durationMin: 50,
      tasks: [
        'sqli-th-win-001',
        'sqli-th-win-003',
        'sqli-pred-005',
        'sqli-classic-medium-001',
        'sqli-classic-medium-003',
        'sqli-classic-medium-006',
      ],
      prompt: '50-minute mid-level mock emphasizing window functions.',
    },
    {
      id: 'sqli-mock-middle-002',
      title: 'Middle mock — analytics',
      difficulty: 3,
      durationMin: 55,
      tasks: [
        'sqli-th-fund-002',
        'sqli-analytics-001',
        'sqli-analytics-004',
        'sqli-analytics-007',
        'sqli-classic-medium-007',
      ],
      prompt: 'Mixed analytics interview cases plus one classic.',
    },
    {
      id: 'sqli-mock-senior-001',
      title: 'Senior mock — hard SQL',
      difficulty: 5,
      durationMin: 60,
      tasks: [
        'sqli-th-perf-002',
        'sqli-th-des-007',
        'sqli-classic-hard-001',
        'sqli-classic-hard-002',
        'sqli-classic-hard-004',
      ],
      prompt: '60-minute senior set: theory + hard query problems.',
    },
    {
      id: 'sqli-mock-senior-002',
      title: 'Senior mock — design & transactions',
      difficulty: 4,
      durationMin: 45,
      tasks: [
        'sqli-th-des-001',
        'sqli-th-des-008',
        'sqli-th-txn-005',
        'sqli-th-txn-010',
        'sqli-th-perf-001',
        'sqli-classic-medium-005',
      ],
      prompt: 'Design/performance/transaction verbal plus one medium query.',
    },
    {
      id: 'sqli-mock-product-001',
      title: 'Product analyst mock',
      difficulty: 4,
      durationMin: 60,
      tasks: [
        'sqli-analytics-003',
        'sqli-analytics-005',
        'sqli-analytics-006',
        'sqli-analytics-010',
        'sqli-th-win-014',
      ],
      prompt: 'Product-analytics oriented mock with retention and A/B.',
    },
    {
      id: 'sqli-mock-product-002',
      title: 'Product analyst mock — metrics',
      difficulty: 3,
      durationMin: 40,
      tasks: [
        'sqli-analytics-002',
        'sqli-analytics-008',
        'sqli-analytics-009',
        'sqli-analytics-011',
        'sqli-pred-029',
      ],
      prompt: 'Quick metrics definition and computation set.',
    },
  ];

  for (const mock of mocks) {
    await writeMock({ root, ...mock });
  }
}

async function main() {
  await writeLearnGaps();
  await writeInterviewQuizzes();
  await writeInterviewKatas();
  await writeMocks();

  const quizzes = allQuizzes().length;
  const katas =
    LEARN_GAP_KATAS.length +
    CLASSIC_EASY.length +
    CLASSIC_MEDIUM.length +
    CLASSIC_HARD.length +
    ANALYTICS_CASES.length;
  console.log(
    `Generated ${quizzes} quizzes, ${katas} katas, 8 mocks under content/`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
