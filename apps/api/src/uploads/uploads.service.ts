import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { UserDatasetSummary } from '@analyst-edu/shared';
import { Pool } from 'pg';
import type { AppConfig } from '../config/configuration.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';

const IDENT = /^[a-z][a-z0-9_]*$/i;
const MAX_COLS = 40;

@Injectable()
export class UploadsService implements OnModuleDestroy {
  private readonly pool: Pool;
  private readonly maxBytes: number;
  private readonly maxRows: number;
  private readonly maxDatasets: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService<AppConfig, true>,
  ) {
    const pg = config.get('pgSandboxLoader', { infer: true });
    this.pool = new Pool({
      host: pg.host,
      port: pg.port,
      database: pg.database,
      user: pg.user,
      password: pg.password,
      max: 4,
      application_name: 'analyst-edu-uploads',
    });
    const uploads = config.get('uploads', { infer: true });
    this.maxBytes = uploads.maxBytes;
    this.maxRows = uploads.maxRows;
    this.maxDatasets = uploads.maxDatasetsPerUser;
  }

  async onModuleDestroy(): Promise<void> {
    await this.pool.end();
  }

  async listMine(user: AuthUser): Promise<UserDatasetSummary[]> {
    const rows = await this.prisma.userDataset.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
    });
    return rows.map(toSummary);
  }

  async listPublic(): Promise<UserDatasetSummary[]> {
    const rows = await this.prisma.userDataset.findMany({
      where: { isPublic: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map(toSummary);
  }

  async uploadCsv(
    user: AuthUser,
    meta: { title: string; slug: string; isPublic?: boolean },
    csvText: string,
  ): Promise<UserDatasetSummary> {
    if (Buffer.byteLength(csvText, 'utf8') > this.maxBytes) {
      throw new BadRequestException(
        `CSV exceeds the ${this.maxBytes} byte upload limit`,
      );
    }
    if (!IDENT.test(meta.slug)) {
      throw new BadRequestException('Invalid dataset slug');
    }

    const existingCount = await this.prisma.userDataset.count({
      where: { userId: user.id },
    });
    if (existingCount >= this.maxDatasets) {
      throw new BadRequestException(
        `Upload quota reached (${this.maxDatasets} datasets)`,
      );
    }

    const { columns, rows } = parseCsv(csvText, this.maxRows);
    if (columns.length < 1 || columns.length > MAX_COLS) {
      throw new BadRequestException(
        `CSV must have between 1 and ${MAX_COLS} columns`,
      );
    }

    // Postgres identifiers truncate at 63 bytes — keep schema names unique and short.
    const userPart = user.id.replace(/[^a-z0-9]/gi, '').slice(0, 12).toLowerCase();
    const slugPart = meta.slug.slice(0, 24).toLowerCase();
    const schemaName = `u_${userPart}_${slugPart}`.slice(0, 63);
    if (!/^u_[a-z0-9_]+$/i.test(schemaName)) {
      throw new BadRequestException('Could not derive a safe schema name');
    }

    const tableName = 'data';
    const isPublic = Boolean(meta.isPublic);
    try {
      await this.materializeTable(schemaName, tableName, columns, rows, isPublic);
    } catch (error) {
      throwSandboxError(error);
    }

    const record = await this.prisma.userDataset.upsert({
      where: {
        userId_slug: { userId: user.id, slug: meta.slug },
      },
      create: {
        userId: user.id,
        slug: meta.slug,
        title: meta.title,
        schemaName,
        tableName,
        columns,
        rowCount: rows.length,
        isPublic,
      },
      update: {
        title: meta.title,
        schemaName,
        tableName,
        columns,
        rowCount: rows.length,
        isPublic,
      },
    });

    return toSummary(record);
  }

  async remove(user: AuthUser, id: string): Promise<void> {
    const row = await this.prisma.userDataset.findUnique({ where: { id } });
    if (!row) {
      throw new NotFoundException('Dataset not found');
    }
    if (row.userId !== user.id) {
      throw new ForbiddenException();
    }

    const client = await this.pool.connect();
    try {
      await client.query(`DROP SCHEMA IF EXISTS ${quoteIdent(row.schemaName)} CASCADE`);
    } finally {
      client.release();
    }

    await this.prisma.userDataset.delete({ where: { id } });
  }

  private async materializeTable(
    schemaName: string,
    tableName: string,
    columns: { name: string; type: string }[],
    rows: string[][],
    isPublic: boolean,
  ): Promise<void> {
    const client = await this.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(`DROP SCHEMA IF EXISTS ${quoteIdent(schemaName)} CASCADE`);
      await client.query(`CREATE SCHEMA ${quoteIdent(schemaName)}`);
      const colDefs = columns
        .map((col) => `${quoteIdent(col.name)} TEXT`)
        .join(', ');
      await client.query(
        `CREATE TABLE ${quoteIdent(schemaName)}.${quoteIdent(tableName)} (${colDefs})`,
      );

      if (rows.length > 0) {
        const colList = columns.map((c) => quoteIdent(c.name)).join(', ');
        const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
        const insertSql = `INSERT INTO ${quoteIdent(schemaName)}.${quoteIdent(tableName)} (${colList}) VALUES (${placeholders})`;
        for (const row of rows) {
          await client.query(insertSql, row);
        }
      }

      // Only public uploads are granted to the shared learner_ro role.
      // Private uploads are queried by the owner via a read-only loader session
      // (see PostgresAdapter role "owner"), gated by DatasetAccessService.
      if (isPublic) {
        await client.query(
          `GRANT USAGE ON SCHEMA ${quoteIdent(schemaName)} TO learner_ro`,
        );
        await client.query(
          `GRANT SELECT ON ALL TABLES IN SCHEMA ${quoteIdent(schemaName)} TO learner_ro`,
        );
      }
      await client.query('COMMIT');
    } catch (error) {
      try {
        await client.query('ROLLBACK');
      } catch {
        // ignore
      }
      throw error;
    } finally {
      client.release();
    }
  }
}

function quoteIdent(ident: string): string {
  return `"${ident.replaceAll('"', '""')}"`;
}

function throwSandboxError(error: unknown): never {
  const message =
    error instanceof Error ? error.message : 'Unknown sandbox error';
  if (/permission denied/i.test(message)) {
    throw new ServiceUnavailableException(
      'Sandbox loader cannot create upload schemas. Grant CREATE on the sandbox database to role loader (see infra/pg-sandbox/init/01-roles.sh).',
    );
  }
  if (/ECONNREFUSED|timeout|connect/i.test(message)) {
    throw new ServiceUnavailableException(
      'Postgres sandbox is unreachable. Is pg-sandbox running?',
    );
  }
  throw error;
}

function parseCsv(
  text: string,
  maxRows: number,
): { columns: { name: string; type: string }[]; rows: string[][] } {
  const lines = text
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0);
  if (lines.length < 2) {
    throw new BadRequestException('CSV needs a header row and at least one data row');
  }

  const headers = splitCsvLine(lines[0]!);
  if (headers.some((h) => !IDENT.test(h))) {
    throw new BadRequestException(
      'Column names must be identifiers (letters, digits, underscore)',
    );
  }

  const rows: string[][] = [];
  for (const line of lines.slice(1)) {
    if (rows.length >= maxRows) {
      throw new BadRequestException(`CSV exceeds the ${maxRows} row limit`);
    }
    const cells = splitCsvLine(line);
    if (cells.length !== headers.length) {
      throw new BadRequestException('CSV row has a different column count than the header');
    }
    rows.push(cells);
  }

  return {
    columns: headers.map((name) => ({ name, type: 'text' })),
    rows,
  };
}

/** Minimal RFC4180-ish splitter for quoted fields. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cur += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === ',') {
      out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  out.push(cur.trim());
  return out;
}

function toSummary(row: {
  id: string;
  slug: string;
  title: string;
  schemaName: string;
  tableName: string;
  rowCount: number;
  isPublic: boolean;
  columns: unknown;
  createdAt: Date;
}): UserDatasetSummary {
  const columns = Array.isArray(row.columns)
    ? (row.columns as { name: string; type: string }[])
    : [];
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    schemaName: row.schemaName,
    tableName: row.tableName,
    rowCount: row.rowCount,
    isPublic: row.isPublic,
    columns,
    createdAt: row.createdAt.toISOString(),
  };
}
