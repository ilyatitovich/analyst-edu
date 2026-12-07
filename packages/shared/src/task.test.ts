import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TaskSchema } from './task.js';

test('TaskSchema accepts a valid kata', () => {
  const task = TaskSchema.parse({
    id: 'sql-group-by-007',
    skill: 'group-by',
    difficulty: 2,
    dataset: 'ecommerce',
    dialects: ['postgres', 'clickhouse'],
    title: 'Revenue per category in 2025',
    prompt: 'Return revenue per category.',
    theory_refs: ['group-by/having'],
    hints: ['Filter before aggregating'],
    solution: {
      postgres: 'SELECT 1',
      clickhouse: 'SELECT 1',
    },
    check: {
      mode: 'resultset',
      order_sensitive: false,
      float_epsilon: 0.01,
      hidden_variants: ['ecommerce_v2'],
    },
  });

  assert.equal(task.id, 'sql-group-by-007');
  assert.equal(task.kind, 'kata');
  assert.equal(task.check.match_column_names, true);
  assert.deepEqual(task.dialects, ['postgres', 'clickhouse']);
});

test('TaskSchema accepts a quiz without dataset', () => {
  const task = TaskSchema.parse({
    id: 'sqli-th-where-having-001',
    skill: 'iv-theory-fundamentals',
    kind: 'quiz',
    difficulty: 1,
    title: 'WHERE vs HAVING',
    prompt: 'Which statement is true?',
    tags: ['aggregation', 'execution-order'],
    quiz: {
      type: 'single',
      options: [
        { id: 'a', text: 'HAVING filters rows before grouping' },
        {
          id: 'b',
          text: 'WHERE filters rows before grouping; HAVING filters groups after aggregation',
        },
      ],
      correct: ['b'],
      explanation: 'WHERE runs before GROUP BY; HAVING runs after.',
    },
    check: { mode: 'choice' },
  });

  assert.equal(task.kind, 'quiz');
  assert.equal(task.dataset, undefined);
  assert.deepEqual(task.quiz?.correct, ['b']);
});

test('TaskSchema accepts a mock config', () => {
  const task = TaskSchema.parse({
    id: 'sqli-mock-junior-001',
    skill: 'iv-mock',
    kind: 'mock',
    difficulty: 2,
    title: 'Junior mock interview',
    prompt: 'Timed set of fundamentals.',
    mock: {
      duration_min: 45,
      tasks: ['sqli-th-where-having-001', 'sqli-classic-easy-001'],
    },
    check: { mode: 'rubric' },
  });

  assert.equal(task.kind, 'mock');
  assert.equal(task.mock?.duration_min, 45);
});
