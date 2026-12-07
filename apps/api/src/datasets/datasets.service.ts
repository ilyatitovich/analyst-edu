import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DatasetSlugSchema,
  DialectSchema,
  type QueryResult,
} from '@analyst-edu/shared';
import { DATASET_CATALOG } from '../content/dataset-catalog.js';
import { ExecutionService } from '../execution/execution.service.js';
import {
  DATASET_SCHEMAS,
  findDatasetSchema,
  type DatasetSchema,
} from './schema-catalog.js';

const TABLE_NAME = /^[a-z_][a-z0-9_]*$/i;
const EXPORT_ROW_CAP = 50_000;

@Injectable()
export class DatasetsService {
  constructor(private readonly execution: ExecutionService) {}

  list() {
    return DATASET_CATALOG.map((dataset) => ({
      slug: dataset.slug,
      title: dataset.title,
      description: dataset.description,
      domain: dataset.domain,
      variants: dataset.variants
        .filter((v) => !v.isHidden)
        .map((v) => ({ slug: v.slug, title: v.title })),
    }));
  }

  getSchema(slug: string): DatasetSchema {
    const schema = findDatasetSchema(slug);
    if (!schema) {
      throw new NotFoundException(`Dataset ${slug} not found`);
    }
    return schema;
  }

  listSchemas(): DatasetSchema[] {
    return DATASET_SCHEMAS;
  }

  async sampleRows(
    slug: string,
    table: string,
    dialectRaw: string,
    userKey: string,
  ): Promise<QueryResult> {
    if (!TABLE_NAME.test(table)) {
      throw new BadRequestException('Invalid table name');
    }

    const schema = this.getSchema(slug);
    if (!schema.tables.some((t) => t.name === table)) {
      throw new NotFoundException(`Table ${table} not found in ${slug}`);
    }

    const dialect = DialectSchema.parse(dialectRaw);
    const dataset = DatasetSlugSchema.parse(slug);

    return this.execution.run(
      {
        dialect,
        dataset,
        sql: `SELECT * FROM ${table} LIMIT 5`,
      },
      { userKey, sync: true },
    );
  }

  /**
   * Export a table as CSV for the in-browser Pyodide Python runtime.
   * Caps rows so browser memory stays bounded.
   */
  async exportCsv(
    slug: string,
    table: string,
    userKey: string,
  ): Promise<{ filename: string; csv: string; rowCount: number }> {
    if (!TABLE_NAME.test(table)) {
      throw new BadRequestException('Invalid table name');
    }

    const schema = this.getSchema(slug);
    if (!schema.tables.some((t) => t.name === table)) {
      throw new NotFoundException(`Table ${table} not found in ${slug}`);
    }

    const dataset = DatasetSlugSchema.parse(slug);
    // Trusted export path: bypass the learner 1000-row cap so Python answers match.
    const result = await this.execution.runSync(
      {
        dialect: 'postgres',
        dataset,
        sql: `SELECT * FROM ${table} LIMIT ${EXPORT_ROW_CAP}`,
      },
      'checker',
      {
        maxRows: EXPORT_ROW_CAP,
        maxResultBytes: 32 * 1024 * 1024,
        statementTimeoutMs: 60_000,
      },
    );

    if (result.truncated) {
      throw new BadRequestException(
        `Export truncated at ${result.rowCount} rows — table exceeds the export cap`,
      );
    }

    const header = result.columns.map((c) => escapeCsv(c.name)).join(',');
    const lines = result.rows.map((row) =>
      row.map((cell) => escapeCsv(cell === null ? '' : String(cell))).join(','),
    );

    return {
      filename: `${slug}_${table}.csv`,
      csv: [header, ...lines].join('\n'),
      rowCount: result.rowCount,
    };
  }
}

function escapeCsv(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }
  return value;
}
