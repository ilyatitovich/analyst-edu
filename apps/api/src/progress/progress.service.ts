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
import { rankForXp, xpForDifficulty } from './rank.js';

@Injectable()
export class ProgressService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly checker: CheckerService,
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

    return {
      xp: dbUser.xp,
      rank: dbUser.rank,
      streakDays: dbUser.streakDays,
      skills: skillProgress,
      solvedTaskIds,
      taskStatuses,
      continueTaskId: lastFailOrRun?.task.slug ?? null,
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
    if (!task.dialects.includes(input.dialect as Dialect)) {
      throw new BadRequestException(
        `Dialect ${input.dialect} is not supported for this task`,
      );
    }
    if (input.dialect === 'mysql') {
      throw new BadRequestException('MySQL submissions are not available yet');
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

    const submission = await this.prisma.submission.create({
      data: {
        userId: user.id,
        taskId: task.id,
        dialect: input.dialect as Dialect,
        sql: input.sql,
        status: 'running',
      },
    });

    let check;
    let status: SubmissionStatus = 'error';
    let message: string | undefined;
    let diffJson: object | undefined;
    let xpAwarded = 0;
    let masteredSkill = false;

    try {
      check = await this.checker.check({
        dialect: input.dialect,
        dataset: DatasetSlugSchema.parse(task.dataset.slug),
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
      const priorPass = await this.prisma.submission.findFirst({
        where: {
          userId: user.id,
          taskId: task.id,
          status: 'passed',
          id: { not: submission.id },
        },
      });
      if (!priorPass) {
        xpAwarded = xpForDifficulty(task.difficulty);
        masteredSkill = await this.applyPassRewards(
          user.id,
          task,
          xpAwarded,
        );
      } else {
        await this.touchStreak(user.id);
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

  private async applyPassRewards(
    userId: string,
    task: {
      id: string;
      difficulty: number;
      kind: string;
      skillId: string;
      skill: {
        id: string;
        masteryKataCount: number;
        hardDifficultyMin: number;
      };
    },
    xpAwarded: number,
  ): Promise<boolean> {
    await this.touchStreak(userId);

    const user = await this.prisma.user.update({
      where: { id: userId },
      data: { xp: { increment: xpAwarded } },
    });
    const rank = rankForXp(user.xp);
    if (rank !== user.rank) {
      await this.prisma.user.update({
        where: { id: userId },
        data: { rank },
      });
    }

    if (task.kind !== 'kata') {
      return false;
    }

    const isHard = task.difficulty >= task.skill.hardDifficultyMin;
    const progress = await this.prisma.userSkillProgress.upsert({
      where: {
        userId_skillId: { userId, skillId: task.skillId },
      },
      create: {
        userId,
        skillId: task.skillId,
        solvedKataCount: 1,
        solvedHardCount: isHard ? 1 : 0,
      },
      update: {
        solvedKataCount: { increment: 1 },
        solvedHardCount: isHard ? { increment: 1 } : undefined,
      },
    });

    if (progress.mastered) {
      return false;
    }

    const solvedKatas = progress.solvedKataCount;
    const solvedHard = progress.solvedHardCount;
    const mastered =
      solvedKatas >= task.skill.masteryKataCount && solvedHard >= 1;

    if (mastered) {
      await this.prisma.userSkillProgress.update({
        where: { id: progress.id },
        data: { mastered: true, masteredAt: new Date() },
      });
      return true;
    }
    return false;
  }

  private async touchStreak(userId: string): Promise<void> {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
    });
    const today = utcDateOnly(new Date());
    const last = user.lastActiveOn
      ? utcDateOnly(user.lastActiveOn)
      : null;

    let streakDays = user.streakDays;
    if (!last) {
      streakDays = 1;
    } else {
      const diffDays = Math.round(
        (today.getTime() - last.getTime()) / (24 * 60 * 60 * 1000),
      );
      if (diffDays === 0) {
        // already counted today
      } else if (diffDays === 1) {
        streakDays += 1;
      } else {
        streakDays = 1;
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { lastActiveOn: today, streakDays },
    });
  }
}

function utcDateOnly(date: Date): Date {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}
