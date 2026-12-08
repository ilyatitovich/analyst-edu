import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import {
  DatasetSlugSchema,
  type DatasetSlug,
  type QueryResult,
  type TaskCheck,
} from '@analyst-edu/shared';
import { ExecutionService } from '../execution/execution.service.js';
import { assertSafeSingleStatement } from '../execution/sql-guard.js';
import { compareWithTaskCheck } from './compare-results.js';
import type {
  CheckerCheckResult,
  CheckSubmissionInput,
  VariantCheckDetail,
  WritableCheckSubmissionInput,
} from './checker.types.js';

@Injectable()
export class CheckerService {
  private readonly logger = new Logger(CheckerService.name);

  constructor(private readonly execution: ExecutionService) {}

  /**
   * Run the user and reference queries on the visible dataset, compare them,
   * then re-run both on each hidden variant so hardcoded answers fail.
   */
  async check(input: CheckSubmissionInput): Promise<CheckerCheckResult> {
    if (input.check.mode === 'rubric') {
      throw new BadRequestException(
        'Rubric checks are not supported by the SQL checker',
      );
    }

    const started = performance.now();
    const variants: VariantCheckDetail[] = [];

    const visible = await this.compareOnDataset(
      input.dataset,
      input,
      'visible',
    );

    if (!visible.passed) {
      return {
        passed: false,
        diff: visible.diff,
        visible: visible.userResult,
        durationMs: Math.round(performance.now() - started),
        variants,
      };
    }

    for (const variant of input.check.hidden_variants) {
      const dataset = parseDatasetSlug(variant);
      const outcome = await this.compareOnDataset(dataset, input, 'hidden');
      variants.push({
        dataset,
        passed: outcome.passed,
        message: outcome.diff?.message,
      });

      if (!outcome.passed) {
        return {
          passed: false,
          // Never leak reference rows from hidden variants to the client.
          diff: {
            missingRows: [],
            extraRows: [],
            wrongColumns: outcome.diff?.wrongColumns ?? [],
            message:
              outcome.diff?.message ??
              `Failed on hidden variant ${dataset}`,
          },
          visible: visible.userResult,
          durationMs: Math.round(performance.now() - started),
          variants,
        };
      }
    }

    return {
      passed: true,
      visible: visible.userResult,
      durationMs: Math.round(performance.now() - started),
      variants,
    };
  }

  /** Grade DDL/DML scripts by comparing assert SELECT results after each script. */
  async checkWritable(
    input: WritableCheckSubmissionInput,
  ): Promise<CheckerCheckResult> {
    if (input.check.mode === 'rubric') {
      throw new BadRequestException(
        'Rubric checks are not supported by the SQL checker',
      );
    }
    if (!input.assertSql?.trim()) {
      throw new BadRequestException('Writable checks require assert SQL');
    }

    const started = performance.now();
    const [referenceResult, userResult] = await Promise.all([
      this.execution.runWritableScript({
        ownerKey: `ref_${input.taskSlug}`,
        taskSlug: input.taskSlug,
        script: input.referenceSql,
        seedSql: input.seedSql,
        assertSql: input.assertSql,
        role: 'learner',
      }),
      this.execution.runWritableScript({
        ownerKey: input.userId,
        taskSlug: input.taskSlug,
        script: input.userSql,
        seedSql: input.seedSql,
        assertSql: input.assertSql,
        role: 'learner',
      }),
    ]);

    if (input.check.mode === 'scalar') {
      const outcome = compareScalar(referenceResult, userResult, input.check);
      return {
        ...outcome,
        visible: userResult,
        durationMs: Math.round(performance.now() - started),
      };
    }

    const outcome = compareWithTaskCheck(
      referenceResult,
      userResult,
      input.check,
    );
    if (!outcome.passed) {
      this.logger.debug(
        `Writable check failed (${input.taskSlug}): ${outcome.diff.message}`,
      );
    }
    return {
      ...outcome,
      visible: userResult,
      durationMs: Math.round(performance.now() - started),
    };
  }

  private async compareOnDataset(
    dataset: DatasetSlug,
    input: CheckSubmissionInput,
    label: 'visible' | 'hidden',
  ): Promise<{
    passed: boolean;
    diff?: CheckerCheckResult['diff'];
    userResult: QueryResult;
  }> {
    const [referenceResult, userResult] = await Promise.all([
      this.runTrusted(input.dialect, dataset, input.referenceSql),
      this.runTrusted(input.dialect, dataset, input.userSql),
    ]);

    if (input.check.mode === 'scalar') {
      const outcome = compareScalar(referenceResult, userResult, input.check);
      if (!outcome.passed) {
        this.logger.debug(
          `Scalar check failed (${label}/${dataset}): ${outcome.diff.message}`,
        );
      }
      return { ...outcome, userResult };
    }

    const outcome = compareWithTaskCheck(
      referenceResult,
      userResult,
      input.check,
    );
    if (!outcome.passed) {
      this.logger.debug(
        `Resultset check failed (${label}/${dataset}): ${outcome.diff.message}`,
      );
    }
    return { ...outcome, userResult };
  }

  private async runTrusted(
    dialect: CheckSubmissionInput['dialect'],
    dataset: DatasetSlug,
    sql: string,
  ): Promise<QueryResult> {
    const safeSql = assertSafeSingleStatement(sql);
    try {
      return await this.execution.runSync(
        {
          dialect,
          dataset,
          sql: safeSql,
        },
        'checker',
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Query execution failed';
      throw new BadRequestException(
        `Execution failed on ${dialect}/${dataset}: ${message}`,
      );
    }
  }
}

function parseDatasetSlug(value: string): DatasetSlug {
  const parsed = DatasetSlugSchema.safeParse(value);
  if (!parsed.success) {
    throw new BadRequestException(`Unknown dataset variant: ${value}`);
  }
  return parsed.data;
}

function compareScalar(
  expected: QueryResult,
  actual: QueryResult,
  check: TaskCheck,
) {
  if (expected.rows.length !== 1 || expected.columns.length !== 1) {
    return {
      passed: false,
      diff: {
        missingRows: [],
        extraRows: [],
        wrongColumns: [],
        message: 'Reference scalar query must return exactly one cell',
      },
    };
  }
  if (actual.rows.length !== 1 || actual.columns.length !== 1) {
    return {
      passed: false,
      diff: {
        missingRows: expected.rows,
        extraRows: actual.rows,
        wrongColumns:
          actual.columns.length === 1
            ? []
            : [
                `expected 1 column for scalar check, got ${actual.columns.length}`,
              ],
        message: 'Scalar answer must be a single cell',
      },
    };
  }

  return compareWithTaskCheck(expected, actual, {
    order_sensitive: true,
    float_epsilon: check.float_epsilon,
    match_column_names: check.match_column_names,
  });
}
