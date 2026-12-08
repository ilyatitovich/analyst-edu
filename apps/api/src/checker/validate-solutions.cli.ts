/**
 * CI / local CLI: run every content reference solution through CheckerService
 * (self-check on the visible dataset + hidden variants), and validate quizzes.
 *
 * Usage (from repo root):
 *   pnpm content:validate-solutions
 */
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DatasetSlugSchema, type Dialect } from '@analyst-edu/shared';
import { CheckerService } from './checker.service.js';
import { loadContentTasks } from '../content/load-content-tasks.js';
import { ValidateSolutionsModule } from './validate-solutions.module.js';

const SUPPORTED_DIALECTS = new Set<Dialect>(
  process.env.MYSQL_VALIDATE === '1'
    ? ['postgres', 'clickhouse', 'mysql']
    : ['postgres', 'clickhouse'],
);

async function main(): Promise<void> {
  const logger = new Logger('ValidateSolutions');
  const tasks = await loadContentTasks();

  if (tasks.length === 0) {
    logger.warn('No content tasks found — nothing to validate');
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
    let quizChecks = 0;

    for (const { task, sourcePath } of tasks) {
      if (task.kind === 'quiz' || task.check.mode === 'choice') {
        quizChecks += 1;
        const quizFailures = validateQuiz(task, sourcePath, logger);
        failures += quizFailures;
        continue;
      }

      if (task.kind === 'mock') {
        if (!task.mock || task.mock.tasks.length < 1) {
          failures += 1;
          logger.error(`FAIL ${task.id}: mock missing tasks (${sourcePath})`);
        } else {
          logger.log(`ok   ${task.id} (mock, ${task.mock.tasks.length} steps)`);
        }
        continue;
      }

      if (task.check.mode === 'rubric') {
        logger.log(`skip ${task.id} (rubric)`);
        continue;
      }

      if (task.runtime === 'python' || task.runtime === 'excel') {
        if (task.answer === undefined) {
          failures += 1;
          logger.error(`FAIL ${task.id}: missing answer (${sourcePath})`);
        } else {
          logger.log(`ok   ${task.id} (${task.runtime} variable answer present)`);
        }
        continue;
      }

      if (task.check.mode === 'variable') {
        logger.log(`skip ${task.id} (variable)`);
        continue;
      }

      if (task.sandbox?.mode === 'writable') {
        const referenceSql = task.solution?.postgres;
        if (!referenceSql || !task.assert) {
          failures += 1;
          logger.error(
            `FAIL ${task.id}: writable task missing postgres solution or assert (${sourcePath})`,
          );
          continue;
        }
        checks += 1;
        try {
          const result = await checker.checkWritable({
            taskSlug: task.id,
            userId: 'validate',
            userSql: referenceSql,
            referenceSql,
            seedSql: task.seed,
            assertSql: task.assert,
            check: task.check,
          });
          if (!result.passed) {
            failures += 1;
            logger.error(
              `FAIL ${task.id}/writable: ${result.diff?.message ?? 'check failed'}`,
            );
          } else {
            logger.log(
              `ok   ${task.id}/writable (${result.durationMs ?? '?'}ms)`,
            );
          }
        } catch (error) {
          failures += 1;
          const message =
            error instanceof Error ? error.message : String(error);
          logger.error(`FAIL ${task.id}/writable: ${message}`);
        }
        continue;
      }

      if (!task.dataset) {
        failures += 1;
        logger.error(`FAIL ${task.id}: missing dataset (${sourcePath})`);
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

      for (const variant of task.check.hidden_variants) {
        const parsed = DatasetSlugSchema.safeParse(variant);
        if (!parsed.success) {
          failures += 1;
          logger.error(`FAIL ${task.id}: unknown hidden variant "${variant}"`);
        }
      }
    }

    logger.log(
      `Checked ${checks} solution(s) and ${quizChecks} quiz(zes) across ${tasks.length} task(s)`,
    );
    if (failures > 0) {
      logger.error(`${failures} failure(s)`);
      process.exitCode = 1;
      return;
    }
    logger.log('All reference solutions and quizzes passed');
  } finally {
    await app.close();
  }
}

function validateQuiz(
  task: Awaited<ReturnType<typeof loadContentTasks>>[number]['task'],
  sourcePath: string,
  logger: Logger,
): number {
  const quiz = task.quiz;
  if (!quiz) {
    logger.error(`FAIL ${task.id}: quiz kind missing quiz block (${sourcePath})`);
    return 1;
  }
  if (quiz.options.length < 2) {
    logger.error(`FAIL ${task.id}: quiz needs at least 2 options`);
    return 1;
  }
  const optionIds = new Set(quiz.options.map((option) => option.id));
  for (const id of quiz.correct) {
    if (!optionIds.has(id)) {
      logger.error(`FAIL ${task.id}: correct id "${id}" not in options`);
      return 1;
    }
  }
  if (quiz.type === 'single' && quiz.correct.length !== 1) {
    logger.error(`FAIL ${task.id}: single quiz must have exactly 1 correct`);
    return 1;
  }
  if (!quiz.explanation.trim()) {
    logger.error(`FAIL ${task.id}: quiz explanation is empty`);
    return 1;
  }
  logger.log(`ok   ${task.id} (quiz)`);
  return 0;
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.stack ?? error.message : String(error);
  console.error(message);
  process.exitCode = 1;
});
