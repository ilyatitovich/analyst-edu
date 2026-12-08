import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { MockAttempt } from '@analyst-edu/shared';
import type { AuthUser } from '../auth/auth.types.js';
import { PathsService } from '../paths/paths.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MocksService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly paths: PathsService,
  ) {}

  async start(user: AuthUser, taskId: string): Promise<MockAttempt> {
    const task = await this.prisma.task.findUnique({
      where: { slug: taskId },
      include: {
        steps: { orderBy: { sortOrder: 'asc' } },
      },
    });
    if (!task || task.kind !== 'mock') {
      throw new NotFoundException(`Mock task ${taskId} not found`);
    }

    const mockJson = task.mockJson as {
      duration_min?: number;
      tasks?: string[];
    } | null;
    const durationMin = mockJson?.duration_min ?? 45;
    const startedAt = new Date();
    const deadline = new Date(startedAt.getTime() + durationMin * 60_000);

    const attempt = await this.prisma.mockAttempt.create({
      data: {
        userId: user.id,
        taskId: task.id,
        startedAt,
        deadline,
      },
    });

    return this.toDto(attempt, task);
  }

  async getAttempt(user: AuthUser, attemptId: string): Promise<MockAttempt> {
    const attempt = await this.prisma.mockAttempt.findUnique({
      where: { id: attemptId },
      include: {
        task: {
          include: { steps: { orderBy: { sortOrder: 'asc' } } },
        },
      },
    });
    if (!attempt || attempt.userId !== user.id) {
      throw new NotFoundException(`Mock attempt ${attemptId} not found`);
    }
    return this.toDto(attempt, attempt.task);
  }

  async finish(user: AuthUser, attemptId: string): Promise<MockAttempt> {
    const attempt = await this.prisma.mockAttempt.findUnique({
      where: { id: attemptId },
      include: {
        task: {
          include: { steps: { orderBy: { sortOrder: 'asc' } } },
        },
        submissions: {
          where: { status: 'passed' },
          select: { taskId: true },
        },
      },
    });
    if (!attempt || attempt.userId !== user.id) {
      throw new NotFoundException(`Mock attempt ${attemptId} not found`);
    }
    if (attempt.finishedAt) {
      return this.toDto(attempt, attempt.task, attempt.resultsJson);
    }

    const sourceSlugs = attempt.task.steps
      .map((step) => {
        const json = step.checkJson as { source_task?: string } | null;
        return json?.source_task;
      })
      .filter((slug): slug is string => Boolean(slug));

    const sourceTasks = await this.prisma.task.findMany({
      where: { slug: { in: sourceSlugs } },
      select: { id: true, slug: true, tags: true },
    });
    const bySlug = new Map(sourceTasks.map((t) => [t.slug, t]));
    const passedTaskIds = new Set(attempt.submissions.map((s) => s.taskId));

    const results = sourceSlugs.map((slug) => {
      const source = bySlug.get(slug);
      return {
        taskId: slug,
        passed: source ? passedTaskIds.has(source.id) : false,
        tags: source?.tags ?? [],
      };
    });
    const passedCount = results.filter((r) => r.passed).length;
    const score =
      results.length === 0 ? 0 : passedCount / results.length;

    const updated = await this.prisma.mockAttempt.update({
      where: { id: attempt.id },
      data: {
        finishedAt: new Date(),
        score,
        resultsJson: results,
      },
      include: {
        task: {
          include: { steps: { orderBy: { sortOrder: 'asc' } } },
        },
      },
    });

    await this.paths.onAssessmentFinished(
      user.id,
      updated.task.slug,
      updated.id,
      score,
      results,
    );

    return this.toDto(updated, updated.task, results);
  }

  private toDto(
    attempt: {
      id: string;
      startedAt: Date;
      deadline: Date;
      finishedAt: Date | null;
      score: number | null;
      resultsJson?: unknown;
    },
    task: {
      slug: string;
      title: string;
      mockJson: unknown;
      steps: {
        slug: string;
        title: string;
        kind: string;
        checkJson: unknown;
      }[];
    },
    resultsOverride?: unknown,
  ): MockAttempt {
    const mockJson = task.mockJson as { duration_min?: number } | null;
    const resultsRaw = resultsOverride ?? attempt.resultsJson;
    const results = Array.isArray(resultsRaw)
      ? (resultsRaw as {
          taskId: string;
          passed: boolean;
          tags?: string[];
        }[])
      : undefined;
    const passedBySource = new Map(
      (results ?? []).map((r) => [r.taskId, r.passed]),
    );

    return {
      id: attempt.id,
      taskId: task.slug,
      title: task.title,
      startedAt: attempt.startedAt.toISOString(),
      deadline: attempt.deadline.toISOString(),
      finishedAt: attempt.finishedAt?.toISOString() ?? null,
      score: attempt.score,
      durationMin: mockJson?.duration_min ?? 45,
      steps: task.steps.map((step) => {
        const json = step.checkJson as { source_task?: string } | null;
        const sourceTask = json?.source_task ?? step.slug;
        return {
          slug: step.slug,
          title: step.title,
          kind: step.kind,
          sourceTask,
          passed: passedBySource.get(sourceTask),
        };
      }),
      results: results?.map((r) => ({
        taskId: r.taskId,
        passed: r.passed,
        tags: r.tags ?? [],
      })),
    };
  }
}
