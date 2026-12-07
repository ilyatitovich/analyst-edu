import assert from 'node:assert/strict';
import { test } from 'node:test';
import { RunQueryRequestSchema } from './execution.js';

test('RunQueryRequestSchema accepts postgres run payload', () => {
  const parsed = RunQueryRequestSchema.parse({
    dialect: 'postgres',
    dataset: 'ecommerce',
    sql: 'SELECT 1',
  });
  assert.equal(parsed.dialect, 'postgres');
  assert.equal(parsed.dataset, 'ecommerce');
});

test('RunQueryRequestSchema rejects mysql and unknown datasets', () => {
  assert.throws(() =>
    RunQueryRequestSchema.parse({
      dialect: 'mysql',
      dataset: 'ecommerce',
      sql: 'SELECT 1',
    }),
  );
  assert.throws(() =>
    RunQueryRequestSchema.parse({
      dialect: 'postgres',
      dataset: 'unknown',
      sql: 'SELECT 1',
    }),
  );
});
