import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import {
  assertSafeAssertQuery,
  assertSafeSingleStatement,
  assertSafeWritableScript,
  stripSqlComments,
} from './sql-guard.js';

describe('stripSqlComments', () => {
  it('removes line and block comments', () => {
    const sql = `
      -- leading
      SELECT 1 /* inline */ AS n
      -- trailing
    `;
    expect(stripSqlComments(sql).replace(/\s+/g, ' ').trim()).toBe(
      'SELECT 1 AS n',
    );
  });

  it('keeps comment-like text inside string literals', () => {
    expect(stripSqlComments(`SELECT '-- not a comment'`)).toContain(
      `'-- not a comment'`,
    );
  });

  it('strips MySQL # comments', () => {
    expect(stripSqlComments(`SELECT 1 # comment`).trim()).toBe('SELECT 1');
  });

  it('handles E-string escaped quotes without treating the rest as code', () => {
    const stripped = stripSqlComments(`SELECT E'\\'' AS a`);
    expect(stripped).toContain(`E'`);
    // The statement after a crafted breakout must still be visible to the splitter
    // if present — here there is no second statement.
    expect(stripped.includes('SELECT set_config')).toBe(false);
  });
});

describe('assertSafeSingleStatement', () => {
  it('accepts a single SELECT', () => {
    expect(assertSafeSingleStatement('SELECT 1')).toBe('SELECT 1');
  });

  it('allows a trailing semicolon', () => {
    expect(assertSafeSingleStatement('SELECT 1;')).toBe('SELECT 1');
  });

  it('accepts WITH queries', () => {
    const sql = `WITH x AS (SELECT 1 AS n) SELECT n FROM x`;
    expect(assertSafeSingleStatement(sql)).toBe(sql);
  });

  it('rejects multiple statements', () => {
    expect(() =>
      assertSafeSingleStatement('SELECT 1; SELECT 2'),
    ).toThrow(BadRequestException);
  });

  it('rejects empty SQL', () => {
    expect(() => assertSafeSingleStatement('   -- only comment')).toThrow(
      BadRequestException,
    );
  });

  it('rejects write/DDL keywords', () => {
    expect(() => assertSafeSingleStatement('DELETE FROM users')).toThrow(
      BadRequestException,
    );
    expect(() => assertSafeSingleStatement('DROP TABLE users')).toThrow(
      BadRequestException,
    );
    expect(() =>
      assertSafeSingleStatement("INSERT INTO users VALUES (1)"),
    ).toThrow(BadRequestException);
  });

  it('rejects E-string multi-statement breakout attempts', () => {
    const attack =
      "SELECT E'\\'' AS a) q; END; SELECT set_config('statement_timeout','0',false); SELECT 1 --";
    expect(() => assertSafeSingleStatement(attack)).toThrow(BadRequestException);
  });

  it('rejects dollar-quoted multi-statement breakout attempts', () => {
    expect(() =>
      assertSafeSingleStatement("SELECT $$; SELECT 1$$ AS x; SELECT 2"),
    ).toThrow(BadRequestException);
  });

  it('rejects MySQL # comment LIMIT wrapper escape', () => {
    expect(() =>
      assertSafeSingleStatement('SELECT 1) q #'),
    ).toThrow(BadRequestException);
  });

  it('rejects set_config and pg_sleep', () => {
    expect(() =>
      assertSafeSingleStatement(
        "SELECT set_config('statement_timeout','0',false)",
      ),
    ).toThrow(BadRequestException);
    expect(() => assertSafeSingleStatement('SELECT pg_sleep(1)')).toThrow(
      BadRequestException,
    );
  });

  it('rejects catalog probes', () => {
    expect(() =>
      assertSafeSingleStatement('SELECT * FROM pg_stat_activity'),
    ).toThrow(BadRequestException);
    expect(() =>
      assertSafeSingleStatement('SELECT * FROM information_schema.tables'),
    ).toThrow(BadRequestException);
    expect(() =>
      assertSafeSingleStatement('SELECT query FROM system.query_log'),
    ).toThrow(BadRequestException);
  });

  it('rejects non-SELECT statements', () => {
    expect(() => assertSafeSingleStatement('EXPLAIN SELECT 1')).toThrow(
      BadRequestException,
    );
  });
});

describe('assertSafeWritableScript', () => {
  it('accepts multi-statement DDL/DML', () => {
    const stmts = assertSafeWritableScript(`
      CREATE TABLE t (id INT PRIMARY KEY);
      INSERT INTO t VALUES (1);
      SELECT id FROM t;
    `);
    expect(stmts).toHaveLength(3);
  });

  it('rejects GRANT and BEGIN', () => {
    expect(() => assertSafeWritableScript('GRANT SELECT ON t TO public')).toThrow(
      BadRequestException,
    );
    expect(() =>
      assertSafeWritableScript('BEGIN; INSERT INTO t VALUES (1); COMMIT;'),
    ).toThrow(BadRequestException);
  });
});

describe('assertSafeAssertQuery', () => {
  it('allows information_schema selects', () => {
    const sql =
      "SELECT column_name FROM information_schema.columns WHERE table_name = 't'";
    expect(assertSafeAssertQuery(sql)).toBe(sql);
  });
});
