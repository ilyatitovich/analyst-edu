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

test('RunQueryRequestSchema accepts mysql and user upload schemas', () => {
  const mysql = RunQueryRequestSchema.parse({
    dialect: 'mysql',
    dataset: 'ecommerce',
    sql: 'SELECT 1',
  });
  assert.equal(mysql.dialect, 'mysql');

  const userDs = RunQueryRequestSchema.parse({
    dialect: 'postgres',
    dataset: 'u_abc123_train',
    sql: 'SELECT 1',
  });
  assert.equal(userDs.dataset, 'u_abc123_train');
});

test('RunQueryRequestSchema rejects unknown datasets', () => {
  assert.throws(() =>
    RunQueryRequestSchema.parse({
      dialect: 'postgres',
      dataset: 'unknown',
      sql: 'SELECT 1',
    }),
  );
});

test('RunQueryRequestSchema rejects hidden *_v2 variants for learners', () => {
  assert.throws(() =>
    RunQueryRequestSchema.parse({
      dialect: 'postgres',
      dataset: 'ecommerce_v2',
      sql: 'SELECT 1',
    }),
  );
});

test('RunQueryRequestSchema accepts writable practice payload', () => {
  const parsed = RunQueryRequestSchema.parse({
    dialect: 'postgres',
    sql: 'CREATE TABLE t (id INT)',
    task_id: 'schema-ddl-001',
    sandbox_mode: 'writable',
  });
  assert.equal(parsed.sandbox_mode, 'writable');
  assert.equal(parsed.task_id, 'schema-ddl-001');
});
