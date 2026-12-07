import { BadRequestException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { assertSafeSingleStatement, stripSqlComments } from './sql-guard.js';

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
});
