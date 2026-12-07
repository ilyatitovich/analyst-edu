/**
 * CI / local CLI: run every content reference solution through CheckerService
 * (self-check on the visible dataset + hidden variants).
 *
 * Usage (from repo root):
 *   pnpm content:validate-solutions
 */
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DatasetSlugSchema, type Dialect } from '@analyst-edu/shared';
import { CheckerService } from './checker.service.js';
import { loadContentTasks } from './load-content-tasks.js';
import { ValidateSolutionsModule } from './validate-solutions.module.js';

const SUPPORTED_DIALECTS = new Set<Dialect>(['postgres', 'clickhouse']);

async function main(): Promise<void> {
  const logger = new Logger('ValidateSolutions');
  const tasks = await loadContentTasks();

  if (tasks.length === 0) {
    logger.warn('No content tasks found under content/sql — nothing to validate');
    return;
  }

  const app = await NestFactory.createApplicationContext(
    ValidateSolutionsModule,
    {
      logger: ['error', 'warn', 'log'],
    },
  );

  try {
    const checker = app.get(CheckerService);
    let failures = 0;
    let checks = 0;

    for (const { task, sourcePath } of tasks) {
      if (task.check.mode === 'rubric') {
        logger.log(`skip ${task.id} (rubric)`);
        continue;
      }

      const dataset = DatasetSlugSchema.parse(task.dataset);
      const solutions = task.solution ?? {};

      for (const dialect of task.dialects) {
        if (!SUPPORTED_DIALECTS.has(dialect)) {
          logger.warn(`skip ${task.id}/${dialect} (dialect not supported yet)`);
          continue;
        }

        const referenceSql = solutions[dialect];
        if (!referenceSql) {
          logger.error(
            `FAIL ${task.id}/${dialect}: missing solution (${sourcePath})`,
          );
          failures += 1;
          continue;
        }

        checks += 1;
        try {
          const result = await checker.check({
            dialect: dialect as 'postgres' | 'clickhouse',
            dataset,
            userSql: referenceSql,
            referenceSql,
            check: task.check,
          });

          if (!result.passed) {
            failures += 1;
            logger.error(
              `FAIL ${task.id}/${dialect}: ${result.diff?.message ?? 'check failed'}`,
            );
            if (result.diff?.missingRows?.length) {
              logger.error(
                `  missing (sample): ${JSON.stringify(result.diff.missingRows[0])}`,
              );
            }
            if (result.diff?.extraRows?.length) {
              logger.error(
                `  extra (sample): ${JSON.stringify(result.diff.extraRows[0])}`,
              );
            }
          } else {
            const variantNote =
              result.variants && result.variants.length > 0
                ? ` +${result.variants.length} hidden`
                : '';
            logger.log(
              `ok   ${task.id}/${dialect} (${result.durationMs ?? '?'}ms${variantNote})`,
            );
          }
        } catch (error) {
          failures += 1;
          const message =
            error instanceof Error ? error.message : String(error);
          logger.error(`FAIL ${task.id}/${dialect}: ${message}`);
        }
      }

      // Ensure declared hidden variants are real dataset slugs.
      for (const variant of task.check.hidden_variants) {
        const parsed = DatasetSlugSchema.safeParse(variant);
        if (!parsed.success) {
          failures += 1;
          logger.error(`FAIL ${task.id}: unknown hidden variant "${variant}"`);
        }
      }
    }

    logger.log(`Checked ${checks} solution(s) across ${tasks.length} task(s)`);
    if (failures > 0) {
      logger.error(`${failures} failure(s)`);
      process.exitCode = 1;
      return;
    }
    logger.log('All reference solutions passed');
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
