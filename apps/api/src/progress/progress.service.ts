import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DatasetSlugSchema,
  SubmitTaskRequestSchema,
  type CommunitySolution,
  type Dialect as SharedDialect,
  type SkillProgress,
  type SubmitTaskResponse,
  type TaskCheck,
  type UserProgress,
} from '@analyst-edu/shared';
import { CheckerService } from '../checker/checker.service.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  Dialect,
  SubmissionStatus,
} from '../generated/prisma/client.js';
import { xpForDifficulty } from './rank.js';
import { RewardsService } from './rewards.service.js';
import { buildTagCoverage } from './tag-coverage.js';

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checker: CheckerService,
    private readonly rewards: RewardsService,
  ) {}

  async getMyProgress(user: AuthUser): Promise<UserProgress> {
    const [dbUser, skills, lastFailOrRun, passedSubs, attemptedSubs] =
      await Promise.all([
        this.prisma.user.findUniqueOrThrow({ where: { id: user.id } }),
        this.prisma.skill.findMany({
          orderBy: { sortOrder: 'asc' },
          include: {
            prerequisitesOf: {
              include: { prerequisite: { select: { id: true, slug: true } } },
            },
            progress: { where: { userId: user.id } },
          },
        }),
        this.prisma.submission.findFirst({
          where: {
            userId: user.id,
            status: { in: ['failed', 'error', 'passed'] },
          },
          orderBy: { createdAt: 'desc' },
          include: { task: { select: { slug: true } } },
        }),
        this.prisma.submission.findMany({
          where: { userId: user.id, status: 'passed' },
          distinct: ['taskId'],
          select: { task: { select: { slug: true } } },
        }),
        this.prisma.submission.findMany({
          where: {
            userId: user.id,
            status: { in: ['failed', 'error'] },
          },
          distinct: ['taskId'],
          select: { task: { select: { slug: true } } },
        }),
      ]);

    const mastered = new Set(
      skills
        .filter((skill) => skill.progress[0]?.mastered)
        .map((skill) => skill.id),
    );

    const skillProgress: SkillProgress[] = skills.map((skill) => {
      const progress = skill.progress[0];
      const prereqIds = skill.prerequisitesOf.map((p) => p.prerequisite.id);
      const locked = prereqIds.some((id) => !mastered.has(id));
      return {
        skillSlug: skill.slug,
        solvedKataCount: progress?.solvedKataCount ?? 0,
        solvedHardCount: progress?.solvedHardCount ?? 0,
        masteryKataCount: skill.masteryKataCount,
        mastered: progress?.mastered ?? false,
        locked,
      };
    });

    const solvedTaskIds = passedSubs.map((row) => row.task.slug);
    const solvedSet = new Set(solvedTaskIds);
    const taskStatuses = [
      ...solvedTaskIds.map((taskId) => ({
        taskId,
        status: 'solved' as const,
      })),
      ...attemptedSubs
        .map((row) => row.task.slug)
        .filter((taskId) => !solvedSet.has(taskId))
        .map((taskId) => ({
          taskId,
          status: 'attempted' as const,
        })),
    ];

    const tagCoverage = await buildTagCoverage(this.prisma, solvedSet);

    return {
      xp: dbUser.xp,
      rank: dbUser.rank,
      streakDays: dbUser.streakDays,
      skills: skillProgress,
      solvedTaskIds,
      taskStatuses,
      continueTaskId: lastFailOrRun?.task.slug ?? null,
      tagCoverage,
    };
  }

  async submit(
    user: AuthUser,
    body: unknown,
  ): Promise<SubmitTaskResponse> {
    const input = SubmitTaskRequestSchema.parse(body);
    const task = await this.prisma.task.findUnique({
      where: { slug: input.taskId },
      include: { dataset: true, skill: true },
    });
    if (!task) {
      throw new NotFoundException(`Task ${input.taskId} not found`);
    }

    if (input.attemptId) {
      await this.assertActiveAttempt(user.id, input.attemptId);
    }

    if (input.kind === 'quiz' || task.kind === 'quiz') {
      return this.submitQuiz(user, task, input);
    }

    if (input.kind === 'function') {
      return this.submitFunction(user, task, input);
    }

    if (input.kind === 'chart') {
      return this.submitChart(user, task, input);
    }

    if (input.kind === 'python' || input.kind === 'excel') {
      return this.submitVariable(user, task, input);
    }

    if (!('dialect' in input) || !('sql' in input)) {
      throw new BadRequestException('SQL submission requires dialect and sql');
    }

    if (!task.dialects.includes(input.dialect as Dialect)) {
      throw new BadRequestException(
        `Dialect ${input.dialect} is not supported for this task`,
      );
    }
    const solutions = task.solutions as Partial<Record<SharedDialect, string>>;
    const referenceSql = solutions[input.dialect];
    if (!referenceSql) {
      throw new BadRequestException(
        `No reference solution for dialect ${input.dialect}`,
      );
    }

    const checkConfig: TaskCheck = {
      mode: task.checkMode,
      order_sensitive: task.orderSensitive,
      float_epsilon: task.floatEpsilon,
      match_column_names: task.matchColumnNames,
      hidden_variants: task.hiddenVariants,
    };

    const writable = task.sandboxMode === 'writable';
    if (!writable && !task.dataset) {
      throw new BadRequestException(`Task ${task.slug} has no dataset`);
    }
    if (writable && input.dialect !== 'postgres') {
      throw new BadRequestException('Writable tasks require postgres');
    }
    if (writable && !task.assertSql) {
      throw new BadRequestException(`Task ${task.slug} has no assert SQL`);
    }

    const submission = await this.prisma.submission.create({
      data: {
        userId: user.id,
        taskId: task.id,
        dialect: input.dialect as Dialect,
        sql: input.sql,
        status: 'running',
        attemptId: input.attemptId,
      },
    });

    let check: SubmitTaskResponse['check'];
    let status: SubmissionStatus = 'error';
    let message: string | undefined;
    let diffJson: object | undefined;
    let xpAwarded = 0;
    let masteredSkill = false;

    try {
      check = writable
        ? await this.checker.checkWritable({
            taskSlug: task.slug,
            userId: user.id,
            userSql: input.sql,
            referenceSql,
            seedSql: task.seedSql,
            assertSql: task.assertSql!,
            check: checkConfig,
          })
        : await this.checker.check({
            dialect: input.dialect,
            dataset: DatasetSlugSchema.parse(task.dataset!.slug),
            userSql: input.sql,
            referenceSql,
            check: checkConfig,
          });
      status = check.passed ? 'passed' : 'failed';
      message = check.diff?.message;
      diffJson = check.diff;
    } catch (error) {
      status = 'error';
      message = error instanceof Error ? error.message : 'Checker error';
      check = {
        passed: false,
        diff: { missingRows: [], extraRows: [], wrongColumns: [], message },
        durationMs: 0,
      };
    }

    if (status === 'passed') {
      const first = await this.claimFirstSolve(user.id, task.id);
      if (first) {
        xpAwarded = xpForDifficulty(task.difficulty);
        masteredSkill = await this.rewards.applyPassRewards(
          user.id,
          task,
          xpAwarded,
        );
      } else {
        await this.rewards.touchStreak(user.id);
      }
    }

    const updated = await this.prisma.submission.update({
      where: { id: submission.id },
      data: {
        status,
        message,
        diffJson,
        xpAwarded,
        checkedAt: new Date(),
      },
    });

    return {
      submission: {
        id: updated.id,
        userId: updated.userId,
        taskId: task.slug,
        dialect: input.dialect,
        sql: updated.sql,
        status: updated.status,
        createdAt: updated.createdAt.toISOString(),
        checkedAt: updated.checkedAt?.toISOString(),
        message: updated.message ?? undefined,
      },
      check,
      xpAwarded,
      masteredSkill,
    };
  }

  private async submitVariable(
    user: AuthUser,
    task: {
      id: string;
      slug: string;
      kind: string;
      runtime: string;
      difficulty: number;
      answerJson: unknown;
      answersJson: unknown;
      expectedVariable: string | null;
      floatEpsilon: number;
      skillId: string;
      skill: {
        id: string;
        masteryKataCount: number;
        hardDifficultyMin: number;
      };
    },
    input: {
      kind: 'python' | 'excel';
      answer?: unknown;
      answers?: Record<string, unknown>;
      code?: string;
      attemptId?: string;
    },
  ): Promise<SubmitTaskResponse> {
    if (task.runtime !== input.kind) {
      throw new BadRequestException(
        `Task ${task.slug} expects runtime ${task.runtime}`,
      );
    }
    const expectedMap = normalizeExpectedAnswers(
      task.answersJson ?? task.answerJson,
    );
    if (!expectedMap) {
      throw new BadRequestException(`Task ${task.slug} has no expected answer`);
    }

    const actualMap: Record<string, unknown> = {
      ...(input.answers ?? {}),
    };
    if (input.answer !== undefined && actualMap.default === undefined) {
      actualMap.default = input.answer;
    }

    const failedKeys: string[] = [];
    for (const [key, expected] of Object.entries(expectedMap)) {
      const actual = actualMap[key];
      if (!answersEqual(actual, expected, task.floatEpsilon)) {
        failedKeys.push(key);
      }
    }
    const passed = failedKeys.length === 0;
    const message = passed
      ? 'Correct'
      : `Expected value of ${task.expectedVariable ?? 'answer'} did not match for: ${failedKeys.join(', ')}`;

    return this.finishCheckedSubmission({
      user,
      task,
      passed,
      message,
      code: input.code,
      answerPayload: { answers: actualMap },
      attemptId: input.attemptId,
      // Client-computed answers — practice credit only (no XP / mastery).
      awardXp: false,
    });
  }

  private async submitFunction(
    user: AuthUser,
    task: {
      id: string;
      slug: string;
      kind: string;
      runtime: string;
      difficulty: number;
      testsJson: unknown;
      floatEpsilon: number;
      skillId: string;
      skill: {
        id: string;
        masteryKataCount: number;
        hardDifficultyMin: number;
      };
    },
    input: {
      kind: 'function';
      results: Record<string, unknown>;
      code?: string;
      attemptId?: string;
    },
  ): Promise<SubmitTaskResponse> {
    const tests = task.testsJson as
      | { cases?: { id: string; expected?: unknown }[] }
      | null;
    if (!tests?.cases?.length) {
      throw new BadRequestException(`Task ${task.slug} has no function tests`);
    }
    const failed: string[] = [];
    for (const testCase of tests.cases) {
      if (
        !answersEqual(
          input.results[testCase.id],
          testCase.expected,
          task.floatEpsilon,
        )
      ) {
        failed.push(testCase.id);
      }
    }
    const passed = failed.length === 0;
    const message = passed
      ? 'Correct'
      : `Failed test cases: ${failed.join(', ')}`;
    return this.finishCheckedSubmission({
      user,
      task,
      passed,
      message,
      code: input.code,
      answerPayload: { results: input.results },
      attemptId: input.attemptId,
      awardXp: false,
    });
  }

  private async submitChart(
    user: AuthUser,
    task: {
      id: string;
      slug: string;
      kind: string;
      runtime: string;
      difficulty: number;
      chartJson: unknown;
      floatEpsilon: number;
      skillId: string;
      skill: {
        id: string;
        masteryKataCount: number;
        hardDifficultyMin: number;
      };
    },
    input: {
      kind: 'chart';
      chart: unknown;
      code?: string;
      sql?: string;
      attemptId?: string;
    },
  ): Promise<SubmitTaskResponse> {
    if (!task.chartJson) {
      throw new BadRequestException(`Task ${task.slug} has no chart reference`);
    }
    const { compareCharts } = await import('../checker/compare-charts.js');
    const result = compareCharts(
      task.chartJson as Parameters<typeof compareCharts>[0],
      input.chart,
    );
    return this.finishCheckedSubmission({
      user,
      task,
      passed: result.passed,
      message: result.message ?? (result.passed ? 'Correct' : 'Chart mismatch'),
      code: input.code ?? input.sql,
      answerPayload: { chart: input.chart },
      attemptId: input.attemptId,
      awardXp: false,
    });
  }

  private async finishCheckedSubmission(opts: {
    user: AuthUser;
    task: {
      id: string;
      slug: string;
      kind: string;
      difficulty: number;
      skillId: string;
      skill: {
        id: string;
        masteryKataCount: number;
        hardDifficultyMin: number;
      };
    };
    passed: boolean;
    message: string;
    code?: string;
    answerPayload: object;
    attemptId?: string;
    /** When false, record the pass but award no XP (client-trusted graders). */
    awardXp?: boolean;
  }): Promise<SubmitTaskResponse> {
    const {
      user,
      task,
      passed,
      message,
      code,
      answerPayload,
      attemptId,
      awardXp = true,
    } = opts;
    const submission = await this.prisma.submission.create({
      data: {
        userId: user.id,
        taskId: task.id,
        sql: code ?? '',
        answerJson: JSON.parse(JSON.stringify(answerPayload)) as object,
        status: passed ? 'passed' : 'failed',
        message,
        attemptId,
        checkedAt: new Date(),
      },
    });

    let xpAwarded = 0;
    let masteredSkill = false;
    if (passed) {
      const first = await this.claimFirstSolve(user.id, task.id);
      if (first && awardXp) {
        xpAwarded = xpForDifficulty(task.difficulty);
        masteredSkill = await this.rewards.applyPassRewards(user.id, task, xpAwarded);
        await this.prisma.submission.update({
          where: { id: submission.id },
          data: { xpAwarded },
        });
      } else {
        await this.rewards.touchStreak(user.id);
      }
    }

    return {
      submission: {
        id: submission.id,
        userId: submission.userId,
        taskId: task.slug,
        sql: submission.sql,
        status: submission.status,
        createdAt: submission.createdAt.toISOString(),
        checkedAt: submission.checkedAt?.toISOString(),
        message: submission.message ?? undefined,
      },
      check: {
        passed,
        diff: passed
          ? undefined
          : {
              missingRows: [],
              extraRows: [],
              wrongColumns: [],
              message,
            },
        durationMs: 0,
      },
      xpAwarded,
      masteredSkill,
    };
  }

  private async submitQuiz(
    user: AuthUser,
    task: {
      id: string;
      slug: string;
      kind: string;
      difficulty: number;
      quizJson: unknown;
      skillId: string;
      skill: {
        id: string;
        masteryKataCount: number;
        hardDifficultyMin: number;
      };
    },
    input: { kind?: string; selected?: string[]; attemptId?: string },
  ): Promise<SubmitTaskResponse> {
    if (task.kind !== 'quiz') {
      throw new BadRequestException(`Task ${task.slug} is not a quiz`);
    }
    const quiz = parseQuizJson(task.quizJson);
    const selected = [...new Set(input.selected ?? [])].sort();
    if (selected.length === 0) {
      throw new BadRequestException('Quiz submission requires selected options');
    }

    const correct = [...quiz.correct].sort();
    const passed =
      selected.length === correct.length &&
      selected.every((id, index) => id === correct[index]);

    const submission = await this.prisma.submission.create({
      data: {
        userId: user.id,
        taskId: task.id,
        sql: '',
        answerJson: { selected },
        status: passed ? 'passed' : 'failed',
        message: passed ? 'Correct' : 'Incorrect',
        attemptId: input.attemptId,
        checkedAt: new Date(),
      },
    });

    let xpAwarded = 0;
    let masteredSkill = false;
    if (passed) {
      const first = await this.claimFirstSolve(user.id, task.id);
      if (first) {
        xpAwarded = xpForDifficulty(task.difficulty);
        masteredSkill = await this.rewards.applyPassRewards(
          user.id,
          task,
          xpAwarded,
        );
        await this.prisma.submission.update({
          where: { id: submission.id },
          data: { xpAwarded },
        });
      } else {
        await this.rewards.touchStreak(user.id);
      }
    }

    return {
      submission: {
        id: submission.id,
        userId: submission.userId,
        taskId: task.slug,
        selected,
        status: submission.status,
        createdAt: submission.createdAt.toISOString(),
        checkedAt: submission.checkedAt?.toISOString(),
        message: submission.message ?? undefined,
      },
      check: {
        passed,
        // Show explanation on fail so learners can correct mistakes and retry.
        explanation: quiz.explanation,
        // Reveal the correct option after a successful pass only.
        correct: passed ? quiz.correct : undefined,
        diff: passed
          ? undefined
          : {
              missingRows: [],
              extraRows: [],
              wrongColumns: [],
              message: 'Incorrect answer — review the explanation and try again',
            },
        durationMs: 0,
      },
      xpAwarded,
      masteredSkill,
    };
  }

  /**
   * Atomically claim the first solve for (user, task).
   * Returns true only for the winner of concurrent races.
   */
  private async claimFirstSolve(
    userId: string,
    taskId: string,
  ): Promise<boolean> {
    try {
      await this.prisma.userTaskSolve.create({
        data: { userId, taskId },
      });
      return true;
    } catch (error) {
      // Unique violation → already solved.
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        (error as { code?: string }).code === 'P2002'
      ) {
        return false;
      }
      throw error;
    }
  }

  private async assertActiveAttempt(
    userId: string,
    attemptId: string,
  ): Promise<void> {
    const attempt = await this.prisma.mockAttempt.findUnique({
      where: { id: attemptId },
    });
    if (!attempt || attempt.userId !== userId) {
      throw new NotFoundException(`Mock attempt ${attemptId} not found`);
    }
    if (attempt.finishedAt) {
      throw new BadRequestException('This mock attempt is already finished');
    }
    if (attempt.deadline.getTime() < Date.now()) {
      throw new BadRequestException('This mock attempt has expired');
    }
  }

  async listCommunitySolutions(
    user: AuthUser,
    taskSlug: string,
  ): Promise<CommunitySolution[]> {
    const task = await this.prisma.task.findUnique({
      where: { slug: taskSlug },
    });
    if (!task) {
      throw new NotFoundException(`Task ${taskSlug} not found`);
    }

    const solved = await this.prisma.submission.findFirst({
      where: { userId: user.id, taskId: task.id, status: 'passed' },
    });
    if (!solved) {
      throw new ForbiddenException(
        'Solve the task before viewing community solutions',
      );
    }

    const rows = await this.prisma.submission.findMany({
      where: { taskId: task.id, status: 'passed' },
      orderBy: { createdAt: 'asc' },
      take: 200,
      include: { user: { select: { displayName: true } } },
    });

    const seen = new Set<string>();
    const unique = [];
    for (const row of rows) {
      const key = `${row.userId}:${row.dialect}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      if (!row.dialect || !row.sql) {
        continue;
      }
      unique.push({
        id: row.id,
        dialect: row.dialect,
        sql: row.sql,
        displayName: row.user.displayName,
        createdAt: row.createdAt.toISOString(),
      });
      if (unique.length >= 50) {
        break;
      }
    }
    return unique;
  }
}

function normalizeExpectedAnswers(
  raw: unknown,
): Record<string, unknown> | null {
  if (raw === null || raw === undefined) return null;
  if (
    raw &&
    typeof raw === 'object' &&
    !Array.isArray(raw) &&
    'default' in (raw as object)
  ) {
    return raw as Record<string, unknown>;
  }
  return { default: raw };
}

function answersEqual(
  actual: unknown,
  expected: unknown,
  epsilon: number,
): boolean {
  if (actual === expected) {
    return true;
  }
  if (typeof actual === 'number' && typeof expected === 'number') {
    return Math.abs(actual - expected) <= epsilon;
  }
  if (Array.isArray(actual) && Array.isArray(expected)) {
    if (actual.length !== expected.length) {
      return false;
    }
    return actual.every((item, index) =>
      answersEqual(item, expected[index], epsilon),
    );
  }
  if (
    actual &&
    expected &&
    typeof actual === 'object' &&
    typeof expected === 'object' &&
    !Array.isArray(actual) &&
    !Array.isArray(expected)
  ) {
    const a = actual as Record<string, unknown>;
    const b = expected as Record<string, unknown>;
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    for (const key of keys) {
      if (!answersEqual(a[key], b[key], epsilon)) {
        return false;
      }
    }
    return true;
  }
  // pandas DataFrame.to_dict('records') vs JSON numbers-as-strings
  return JSON.stringify(actual) === JSON.stringify(expected);
}

function parseQuizJson(value: unknown): {
  type: 'single' | 'multiple';
  options: { id: string; text: string }[];
  correct: string[];
  explanation: string;
} {
  if (!value || typeof value !== 'object') {
    throw new BadRequestException('Quiz task is missing quiz data');
  }
  const quiz = value as {
    type?: string;
    options?: { id: string; text: string }[];
    correct?: string[];
    explanation?: string;
  };
  if (
    (quiz.type !== 'single' && quiz.type !== 'multiple') ||
    !Array.isArray(quiz.options) ||
    !Array.isArray(quiz.correct) ||
    typeof quiz.explanation !== 'string'
  ) {
    throw new BadRequestException('Quiz task has invalid quiz data');
  }
  return {
    type: quiz.type,
    options: quiz.options,
    correct: quiz.correct,
    explanation: quiz.explanation,
  };
}
