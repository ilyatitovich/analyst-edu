import { BadRequestException } from '@nestjs/common';

/** DDL / DML / session-control keywords (word-boundary). */
const BLOCKED_KEYWORD =
  /\b(insert|update|delete|merge|truncate|drop|alter|create|grant|revoke|copy|call|do|execute|prepare|deallocate|listen|notify|load|attach|detach|optimize|system|set|reset|begin|commit|rollback|end|vacuum|analyze|reindex|cluster|comment|security\s+label|into|outfile|dumpfile)\b/i;

/** Dangerous functions / table functions / session mutators. */
const BLOCKED_CALL =
  /\b(set_config|pg_sleep|pg_read_file|pg_read_binary_file|pg_ls_dir|pg_stat_file|pg_terminate_backend|pg_cancel_backend|pg_advisory_lock|pg_advisory_xact_lock|lo_import|lo_export|dblink|dblink_exec|dblink_connect|current_setting|load_file|into\s+outfile|url\s*\(|remote\s*\(|file\s*\(|s3\s*\(|hdfs\s*\(|mysql\s*\(|postgresql\s*\(|input\s*\()\b/i;

/** Catalog / cross-schema probes that learners must not touch. */
const BLOCKED_CATALOG =
  /\b(pg_catalog|information_schema|mysql\.|performance_schema|sys\.|system\.|pg_stat_activity|pg_authid|pg_shadow|pg_roles|pg_user|pg_namespace)\b/i;

/**
 * Strip SQL comments while preserving string literals (including E'…',
 * dollar-quoting, and MySQL `#` comments) so single-statement checks are safe.
 */
export function stripSqlComments(sql: string): string {
  let out = '';
  let i = 0;
  let inSingle = false;
  let inDouble = false;
  let inEscape = false; // E'…' or standard_conforming_strings off style
  let dollarTag: string | null = null;

  while (i < sql.length) {
    const ch = sql[i]!;
    const next = sql[i + 1];

    if (dollarTag !== null) {
      if (ch === '$' && sql.startsWith(dollarTag, i)) {
        out += dollarTag;
        i += dollarTag.length;
        dollarTag = null;
        continue;
      }
      out += ch;
      i += 1;
      continue;
    }

    if (inSingle) {
      out += ch;
      if (inEscape && ch === '\\') {
        // Escaped next char (including \').
        if (i + 1 < sql.length) {
          out += sql[i + 1]!;
          i += 2;
          continue;
        }
      }
      if (ch === "'" && next === "'") {
        out += next;
        i += 2;
        continue;
      }
      if (ch === "'" && !(inEscape && sql[i - 1] === '\\')) {
        // In escape strings, \' already handled; bare ' ends the string
        // unless doubled.
        if (inEscape && i > 0 && sql[i - 1] === '\\') {
          i += 1;
          continue;
        }
        inSingle = false;
        inEscape = false;
      }
      i += 1;
      continue;
    }

    if (inDouble) {
      out += ch;
      if (ch === '"' && next === '"') {
        out += next;
        i += 2;
        continue;
      }
      if (ch === '"') {
        inDouble = false;
      }
      i += 1;
      continue;
    }

    // Dollar-quoted string: $$…$$ or $tag$…$tag$
    if (ch === '$') {
      const tagMatch = sql.slice(i).match(/^\$([a-zA-Z_][a-zA-Z0-9_]*)?\$/);
      if (tagMatch) {
        dollarTag = tagMatch[0];
        out += dollarTag;
        i += dollarTag.length;
        continue;
      }
    }

    // E'…' / U&'…' escape / unicode string start
    if ((ch === 'E' || ch === 'e') && next === "'") {
      inSingle = true;
      inEscape = true;
      out += ch;
      out += next;
      i += 2;
      continue;
    }
    if (
      (ch === 'U' || ch === 'u') &&
      next === '&' &&
      sql[i + 2] === "'"
    ) {
      inSingle = true;
      inEscape = false;
      out += sql.slice(i, i + 3);
      i += 3;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      inEscape = false;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      out += ch;
      i += 1;
      continue;
    }

    if (ch === '-' && next === '-') {
      i += 2;
      while (i < sql.length && sql[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    // MySQL hash comment
    if (ch === '#') {
      i += 1;
      while (i < sql.length && sql[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < sql.length - 1 && !(sql[i] === '*' && sql[i + 1] === '/')) {
        i += 1;
      }
      i += 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

function splitStatements(sql: string): string[] {
  // Reuse the same lexer rules as stripSqlComments by first stripping comments
  // (caller already strips). Split on bare semicolons outside strings.
  const statements: string[] = [];
  let current = '';
  let inSingle = false;
  let inDouble = false;
  let inEscape = false;
  let dollarTag: string | null = null;

  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i]!;
    const next = sql[i + 1];

    if (dollarTag !== null) {
      current += ch;
      if (ch === '$' && sql.startsWith(dollarTag, i)) {
        // already added first $; append rest of tag
        const rest = dollarTag.slice(1);
        current += rest;
        i += rest.length;
        dollarTag = null;
      }
      continue;
    }

    if (inSingle) {
      current += ch;
      if (inEscape && ch === '\\' && i + 1 < sql.length) {
        current += sql[i + 1]!;
        i += 1;
        continue;
      }
      if (ch === "'" && next === "'") {
        current += next;
        i += 1;
        continue;
      }
      if (ch === "'") {
        inSingle = false;
        inEscape = false;
      }
      continue;
    }

    if (inDouble) {
      current += ch;
      if (ch === '"' && next === '"') {
        current += next;
        i += 1;
        continue;
      }
      if (ch === '"') {
        inDouble = false;
      }
      continue;
    }

    if (ch === '$') {
      const tagMatch = sql.slice(i).match(/^\$([a-zA-Z_][a-zA-Z0-9_]*)?\$/);
      if (tagMatch) {
        dollarTag = tagMatch[0];
        current += dollarTag;
        i += dollarTag.length - 1;
        continue;
      }
    }

    if ((ch === 'E' || ch === 'e') && next === "'") {
      inSingle = true;
      inEscape = true;
      current += ch;
      continue;
    }

    if (ch === "'") {
      inSingle = true;
      inEscape = false;
      current += ch;
      continue;
    }

    if (ch === '"') {
      inDouble = true;
      current += ch;
      continue;
    }

    if (ch === ';') {
      const trimmed = current.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      current = '';
      continue;
    }

    current += ch;
  }

  const trailing = current.trim();
  if (trailing.length > 0) {
    statements.push(trailing);
  }

  return statements;
}

function assertReadOnlyShape(statement: string): void {
  const normalized = statement.replace(/^\(+/, '').trimStart();
  if (!/^(with|select)\b/i.test(normalized)) {
    throw new BadRequestException(
      'Only read-only SELECT / WITH queries are allowed in the sandbox',
    );
  }
}

/** Reject unbalanced () so LIMIT wrapping cannot be escaped with trailing junk. */
function assertBalancedParens(statement: string): void {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inEscape = false;
  let dollarTag: string | null = null;

  for (let i = 0; i < statement.length; i += 1) {
    const ch = statement[i]!;
    const next = statement[i + 1];

    if (dollarTag !== null) {
      if (ch === '$' && statement.startsWith(dollarTag, i)) {
        i += dollarTag.length - 1;
        dollarTag = null;
      }
      continue;
    }
    if (inSingle) {
      if (inEscape && ch === '\\' && i + 1 < statement.length) {
        i += 1;
        continue;
      }
      if (ch === "'" && next === "'") {
        i += 1;
        continue;
      }
      if (ch === "'") {
        inSingle = false;
        inEscape = false;
      }
      continue;
    }
    if (inDouble) {
      if (ch === '"' && next === '"') {
        i += 1;
        continue;
      }
      if (ch === '"') inDouble = false;
      continue;
    }
    if (ch === '$') {
      const tagMatch = statement.slice(i).match(/^\$([a-zA-Z_][a-zA-Z0-9_]*)?\$/);
      if (tagMatch) {
        dollarTag = tagMatch[0];
        i += dollarTag.length - 1;
        continue;
      }
    }
    if ((ch === 'E' || ch === 'e') && next === "'") {
      inSingle = true;
      inEscape = true;
      continue;
    }
    if (ch === "'") {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '(') depth += 1;
    if (ch === ')') {
      depth -= 1;
      if (depth < 0) {
        throw new BadRequestException('Unbalanced parentheses in SQL');
      }
    }
  }
  if (depth !== 0) {
    throw new BadRequestException('Unbalanced parentheses in SQL');
  }
}

/**
 * Validate a post-script assert SELECT. Allows information_schema / pg_indexes
 * so writable katas can grade schema state without opening general catalog access
 * to arbitrary learner scripts beyond the writable allowlist.
 */
export function assertSafeAssertQuery(sql: string): string {
  const withoutComments = stripSqlComments(sql).trim();
  if (withoutComments.length === 0) {
    throw new BadRequestException('Assert SQL is empty');
  }
  const statements = splitStatements(withoutComments);
  if (statements.length !== 1) {
    throw new BadRequestException('Assert SQL must be a single SELECT');
  }
  const statement = statements[0]!;
  if (BLOCKED_CALL.test(statement)) {
    throw new BadRequestException('Blocked function in assert SQL');
  }
  if (
    /\b(pg_authid|pg_shadow|pg_roles|pg_user|pg_stat_activity|mysql\.|performance_schema|sys\.|system\.)\b/i.test(
      statement,
    )
  ) {
    throw new BadRequestException('Blocked catalog in assert SQL');
  }
  assertReadOnlyShape(statement);
  assertBalancedParens(statement);
  return statement;
}

/** Validate learner SQL: exactly one statement, no obvious write/DDL/exfil. */
export function assertSafeSingleStatement(sql: string): string {
  const withoutComments = stripSqlComments(sql).trim();
  if (withoutComments.length === 0) {
    throw new BadRequestException('SQL query is empty');
  }

  const statements = splitStatements(withoutComments);
  if (statements.length === 0) {
    throw new BadRequestException('SQL query is empty');
  }
  if (statements.length > 1) {
    throw new BadRequestException('Only one SQL statement is allowed per request');
  }

  const statement = statements[0]!;
  if (BLOCKED_KEYWORD.test(statement)) {
    throw new BadRequestException(
      'Only read-only SELECT / WITH queries are allowed in the sandbox',
    );
  }
  if (BLOCKED_CALL.test(statement)) {
    throw new BadRequestException(
      'Blocked function or table function in sandbox SQL',
    );
  }
  if (BLOCKED_CATALOG.test(statement)) {
    throw new BadRequestException('Catalog and system schemas are not allowed');
  }
  assertReadOnlyShape(statement);
  assertBalancedParens(statement);

  return statement;
}

/** Keywords still banned inside the writable practice sandbox. */
const WRITABLE_BLOCKED =
  /\b(merge|copy|call|do|execute|prepare|deallocate|listen|notify|load|attach|detach|optimize|begin|commit|rollback|end|vacuum|analyze|reindex|cluster|security\s+label|grant|revoke)\b/i;

/** Session SET/RESET must not appear as the statement verb (UPDATE SET is fine). */
const WRITABLE_BLOCKED_SESSION =
  /^(set|reset|show)\b/i;

const WRITABLE_BLOCKED_INTO =
  /\binto\s+(outfile|dumpfile)\b/i;

const WRITABLE_BLOCKED_CREATE =
  /\bcreate\s+(database|role|user|group|schema|extension|tablespace|publication|subscription|server|foreign\s+data\s+wrapper|policy|event\s+trigger)\b/i;

const WRITABLE_ALLOWED_START =
  /^(with|select|insert|update|delete|create|alter|drop|truncate|comment)\b/i;

/**
 * Validate a multi-statement DDL/DML practice script for the ephemeral write sandbox.
 * Returns cleaned statements (comments stripped).
 */
export function assertSafeWritableScript(sql: string): string[] {
  const withoutComments = stripSqlComments(sql).trim();
  if (withoutComments.length === 0) {
    throw new BadRequestException('SQL script is empty');
  }

  const statements = splitStatements(withoutComments);
  if (statements.length === 0) {
    throw new BadRequestException('SQL script is empty');
  }
  if (statements.length > 40) {
    throw new BadRequestException('Writable scripts may contain at most 40 statements');
  }

  for (const statement of statements) {
    const normalized = statement.replace(/^\(+/, '').trimStart();
    if (!WRITABLE_ALLOWED_START.test(normalized)) {
      throw new BadRequestException(
        'Writable sandbox allows SELECT/WITH/INSERT/UPDATE/DELETE/CREATE/ALTER/DROP/TRUNCATE only',
      );
    }
    if (WRITABLE_BLOCKED_SESSION.test(normalized)) {
      throw new BadRequestException(
        'Session SET/RESET/SHOW is not allowed in writable sandbox SQL',
      );
    }
    if (
      WRITABLE_BLOCKED.test(statement) ||
      WRITABLE_BLOCKED_CREATE.test(statement) ||
      WRITABLE_BLOCKED_INTO.test(statement)
    ) {
      throw new BadRequestException(
        'Blocked keyword or privilege operation in writable sandbox SQL',
      );
    }
    if (BLOCKED_CALL.test(statement)) {
      throw new BadRequestException(
        'Blocked function or table function in sandbox SQL',
      );
    }
    // Allow information_schema for metadata drills; still block pg_catalog / mysql.
    if (
      /\b(pg_catalog|mysql\.|performance_schema|sys\.|system\.|pg_stat_activity|pg_authid|pg_shadow|pg_roles|pg_user)\b/i.test(
        statement,
      )
    ) {
      throw new BadRequestException('Catalog and system schemas are not allowed');
    }
    assertBalancedParens(statement);
  }

  return statements;
}
