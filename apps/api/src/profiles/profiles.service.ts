import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  UpdateProfileRequestSchema,
  type DifficultyBucket,
  type ProfileLanguageKey,
  type UpdateProfileRequest,
  type UserProfile,
} from '@analyst-edu/shared';
import { Prisma } from '../generated/prisma/client.js';
import type { AuthUser } from '../auth/auth.types.js';
import {
  isReservedUsername,
  isValidUsername,
} from '../auth/username.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { rankProgress } from '../progress/rank.js';
import { buildTagCoverage } from '../progress/tag-coverage.js';
import {
  difficultyBucket,
  formatUtcDate,
  languageKeyFromPass,
  longestStreak,
  utcDaysAgo,
} from './profile-stats.js';

@Injectable()
export class ProfilesService {
  constructor(private readonly prisma: PrismaService) {}

  async getByUsername(
    username: string,
    viewer: AuthUser | null,
  ): Promise<UserProfile> {
    const user = await this.prisma.user.findUnique({
      where: { username: username.toLowerCase() },
    });
    if (!user) {
      throw new NotFoundException('Profile not found');
    }

    const isOwner = viewer?.id === user.id;
    if (!user.isProfilePublic && !isOwner) {
      throw new NotFoundException('Profile not found');
    }

    const since = utcDaysAgo(new Date(), 364);

    const [
      passedSubs,
      tasksByDifficulty,
      tasksByKind,
      statusGroups,
      heatmapRows,
      skillRows,
      recentFirstPasses,
      portfolioRows,
    ] = await Promise.all([
      this.prisma.submission.findMany({
        where: { userId: user.id, status: 'passed' },
        distinct: ['taskId'],
        select: {
          dialect: true,
          task: {
            select: {
              slug: true,
              difficulty: true,
              kind: true,
              runtime: true,
              checkMode: true,
              tags: true,
            },
          },
        },
      }),
      this.prisma.task.groupBy({
        by: ['difficulty'],
        _count: { _all: true },
      }),
      this.prisma.task.groupBy({
        by: ['kind'],
        _count: { _all: true },
      }),
      this.prisma.submission.groupBy({
        by: ['status'],
        where: {
          userId: user.id,
          status: { in: ['passed', 'failed', 'error'] },
        },
        _count: { _all: true },
      }),
      this.prisma.$queryRaw<Array<{ day: Date; count: bigint }>>(
        Prisma.sql`
          SELECT date_trunc('day', "createdAt")::date AS day,
                 COUNT(*)::bigint AS count
          FROM "Submission"
          WHERE "userId" = ${user.id}
            AND "createdAt" >= ${since}
          GROUP BY 1
          ORDER BY 1
        `,
      ),
      this.prisma.userSkillProgress.findMany({
        where: { userId: user.id },
        include: {
          skill: {
            select: {
              slug: true,
              title: true,
              masteryKataCount: true,
              track: { select: { slug: true } },
            },
          },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      this.prisma.submission.findMany({
        where: { userId: user.id, status: 'passed', xpAwarded: { gt: 0 } },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          task: {
            select: {
              slug: true,
              title: true,
              kind: true,
              difficulty: true,
            },
          },
        },
      }),
      this.prisma.portfolioArtifact.findMany({
        where: { userId: user.id, visibility: 'public' },
        orderBy: { publishedAt: 'desc' },
        include: { task: { select: { slug: true } } },
      }),
    ]);

    const solvedSlugs = new Set(passedSubs.map((s) => s.task.slug));

    const difficultyTotals: Record<DifficultyBucket, number> = {
      easy: 0,
      medium: 0,
      hard: 0,
    };
    for (const row of tasksByDifficulty) {
      difficultyTotals[difficultyBucket(row.difficulty)] += row._count._all;
    }

    const difficultySolved: Record<DifficultyBucket, number> = {
      easy: 0,
      medium: 0,
      hard: 0,
    };
    for (const sub of passedSubs) {
      difficultySolved[difficultyBucket(sub.task.difficulty)] += 1;
    }

    const kindTotals = new Map<string, number>();
    for (const row of tasksByKind) {
      kindTotals.set(row.kind, row._count._all);
    }
    const kindSolved = new Map<string, number>();
    for (const sub of passedSubs) {
      kindSolved.set(sub.task.kind, (kindSolved.get(sub.task.kind) ?? 0) + 1);
    }

    const languageSolved = new Map<ProfileLanguageKey, number>();
    for (const sub of passedSubs) {
      const key = languageKeyFromPass({
        dialect: sub.dialect,
        runtime: sub.task.runtime,
        kind: sub.task.kind,
        checkMode: sub.task.checkMode,
      });
      if (!key) continue;
      languageSolved.set(key, (languageSolved.get(key) ?? 0) + 1);
    }

    let passedCount = 0;
    let checkedCount = 0;
    for (const row of statusGroups) {
      checkedCount += row._count._all;
      if (row.status === 'passed') {
        passedCount += row._count._all;
      }
    }

    const activityDays = heatmapRows.map((row) => ({
      date: formatUtcDate(new Date(row.day)),
      count: Number(row.count),
    }));
    const activeDays = activityDays.filter((d) => d.count > 0).length;
    const totalSubmissions = activityDays.reduce((sum, d) => sum + d.count, 0);

    const tagCoverage = await buildTagCoverage(this.prisma, solvedSlugs);
    const topTags = [...tagCoverage]
      .filter((t) => t.solved > 0)
      .sort((a, b) => b.solved - a.solved || a.tag.localeCompare(b.tag))
      .slice(0, 10);

    const allKinds = new Set([...kindTotals.keys(), ...kindSolved.keys()]);

    return {
      user: {
        username: user.username,
        displayName: user.displayName,
        avatarUrl: user.avatarUrl,
        memberSince: user.createdAt.toISOString(),
        isOwner,
        isProfilePublic: user.isProfilePublic,
      },
      rank: rankProgress(user.xp),
      streak: {
        current: user.streakDays,
        longest: Math.max(user.streakDays, longestStreak(activityDays)),
      },
      solvedByDifficulty: (
        ['easy', 'medium', 'hard'] as DifficultyBucket[]
      ).map((bucket) => ({
        bucket,
        solved: difficultySolved[bucket],
        total: difficultyTotals[bucket],
      })),
      solvedByKind: [...allKinds]
        .sort()
        .map((kind) => ({
          kind,
          solved: kindSolved.get(kind) ?? 0,
          total: kindTotals.get(kind) ?? 0,
        })),
      acceptanceRate: checkedCount === 0 ? 0 : passedCount / checkedCount,
      languages: (
        [
          'postgres',
          'clickhouse',
          'mysql',
          'python',
          'excel',
          'chart',
        ] as ProfileLanguageKey[]
      )
        .map((key) => ({ key, solved: languageSolved.get(key) ?? 0 }))
        .filter((row) => row.solved > 0),
      skills: skillRows.map((row) => ({
        skillSlug: row.skill.slug,
        title: row.skill.title,
        trackSlug: row.skill.track.slug,
        solvedKataCount: row.solvedKataCount,
        masteryKataCount: row.skill.masteryKataCount,
        mastered: row.mastered,
        masteredAt: row.masteredAt?.toISOString() ?? null,
      })),
      topTags,
      activity: {
        days: activityDays,
        activeDays,
        totalSubmissions,
      },
      recentSolves: recentFirstPasses.map((row) => ({
        taskId: row.task.slug,
        title: row.task.title,
        kind: row.task.kind,
        difficulty: row.task.difficulty,
        solvedAt: (row.checkedAt ?? row.createdAt).toISOString(),
      })),
      portfolio: portfolioRows.map((row) => ({
        id: row.id,
        pathSlug: row.pathSlug,
        taskId: row.task.slug,
        title: row.title,
        summary: row.summary,
        notebookId: row.notebookId,
        visibility: row.visibility,
        publishedAt: row.publishedAt.toISOString(),
      })),
    };
  }

  async updateMe(
    user: AuthUser,
    body: unknown,
  ): Promise<{ username: string; isProfilePublic: boolean }> {
    let input: UpdateProfileRequest;
    try {
      input = UpdateProfileRequestSchema.parse(body);
    } catch {
      throw new BadRequestException('Invalid profile update');
    }

    if (input.username !== undefined) {
      const username = input.username.toLowerCase();
      if (!isValidUsername(username)) {
        throw new BadRequestException(
          isReservedUsername(username)
            ? 'That username is reserved'
            : 'Invalid username',
        );
      }
      input = { ...input, username };
    }

    try {
      const updated = await this.prisma.user.update({
        where: { id: user.id },
        data: {
          ...(input.username !== undefined
            ? { username: input.username }
            : {}),
          ...(input.isProfilePublic !== undefined
            ? { isProfilePublic: input.isProfilePublic }
            : {}),
        },
        select: { username: true, isProfilePublic: true },
      });
      return updated;
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Username already taken');
      }
      throw error;
    }
  }
}
