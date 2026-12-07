import { Injectable, NotFoundException } from '@nestjs/common';
import {
  CareerPathContentSchema,
  type CareerPathDetail,
  type CareerPathReadiness,
  type CareerPathSummary,
  type CompetencyReadiness,
} from '@analyst-edu/shared';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { AuthUser } from '../auth/auth.types.js';
import { resolveContentRoot } from '../content/resolve-content-root.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class PathsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<CareerPathSummary[]> {
    const rows = await this.prisma.careerPath.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    if (rows.length === 0) {
      await this.syncFromContent();
      return this.list();
    }
    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      competencies: (row.competenciesJson as CareerPathSummary['competencies']) ?? [],
    }));
  }

  async get(slug: string, user?: AuthUser | null): Promise<CareerPathDetail> {
    const row = await this.prisma.careerPath.findUnique({
      where: { slug },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!row) {
      await this.syncFromContent();
      const again = await this.prisma.careerPath.findUnique({
        where: { slug },
        include: { items: { orderBy: { sortOrder: 'asc' } } },
      });
      if (!again) throw new NotFoundException(`Path ${slug} not found`);
      return this.toDetail(again, user);
    }
    return this.toDetail(row, user);
  }

  async readiness(
    slug: string,
    user: AuthUser,
  ): Promise<CareerPathReadiness> {
    const path = await this.get(slug, user);
    const solved = new Set(
      (
        await this.prisma.submission.findMany({
          where: { userId: user.id, status: 'passed' },
          distinct: ['taskId'],
          select: { task: { select: { slug: true, competencies: true } } },
        })
      ).map((s) => s.task.slug),
    );

    const competencyTasks = await this.prisma.task.findMany({
      where: {
        OR: path.competencies.map((c) => ({
          competencies: { has: c.slug },
        })),
      },
      select: { slug: true, competencies: true },
    });

    const competencies: CompetencyReadiness[] = path.competencies.map((c) => {
      const related = competencyTasks.filter((t) =>
        t.competencies.includes(c.slug),
      );
      const solvedCount = related.filter((t) => solved.has(t.slug)).length;
      const total = Math.max(related.length, 1);
      return {
        slug: c.slug,
        title: c.title,
        weight: c.weight,
        score: solvedCount / total,
        solved: solvedCount,
        total: related.length,
      };
    });

    const weightSum = competencies.reduce((s, c) => s + c.weight, 0) || 1;
    const overall =
      competencies.reduce((s, c) => s + c.score * c.weight, 0) / weightSum;

    const weakest =
      [...competencies].sort((a, b) => a.score - b.score)[0]?.slug ?? null;

    const nextItem = path.items.find((item) => !item.completed);
    return {
      slug: path.slug,
      title: path.title,
      overall,
      competencies,
      nextTaskId: await this.resolveNextTaskSlug(nextItem, solved),
      weakestCompetency: weakest,
    };
  }

  /** Curriculum task routes use slugs, never Prisma cuids or skill refs. */
  private async resolveNextTaskSlug(
    nextItem:
      | {
          kind: string;
          ref: string;
          taskId?: string;
          skillSlug?: string;
        }
      | undefined,
    solved: Set<string>,
  ): Promise<string | null> {
    if (!nextItem) return null;

    if (nextItem.kind === 'task') {
      return nextItem.ref;
    }

    if (nextItem.kind === 'skill') {
      const skillSlug = nextItem.skillSlug ?? nextItem.ref;
      const tasks = await this.prisma.task.findMany({
        where: { skill: { slug: skillSlug } },
        orderBy: [{ sortOrder: 'asc' }, { difficulty: 'asc' }, { slug: 'asc' }],
        select: { slug: true },
      });
      return (
        tasks.find((task) => !solved.has(task.slug))?.slug ??
        tasks[0]?.slug ??
        null
      );
    }

    return null;
  }

  async syncFromContent(): Promise<number> {
    const root = await resolveContentRoot();
    const dir = join(root, 'paths');
    let files: string[] = [];
    try {
      files = (await readdir(dir)).filter((f) => /\.ya?ml$/i.test(f));
    } catch {
      return 0;
    }

    let count = 0;
    for (const file of files) {
      const raw = parseYaml(await readFile(join(dir, file), 'utf8'));
      const path = CareerPathContentSchema.parse(raw);
      const db = await this.prisma.careerPath.upsert({
        where: { slug: path.slug },
        create: {
          slug: path.slug,
          title: path.title,
          description: path.description,
          sortOrder: path.order,
          competenciesJson: path.competencies,
        },
        update: {
          title: path.title,
          description: path.description,
          sortOrder: path.order,
          competenciesJson: path.competencies,
        },
      });
      await this.prisma.careerPathItem.deleteMany({ where: { pathId: db.id } });
      for (const item of path.items) {
        let taskId: string | null = null;
        let skillSlug: string | null = null;
        if (item.kind === 'task') {
          const task = await this.prisma.task.findUnique({
            where: { slug: item.ref },
            select: { id: true },
          });
          taskId = task?.id ?? null;
        } else if (item.kind === 'skill') {
          skillSlug = item.ref;
        }
        await this.prisma.careerPathItem.create({
          data: {
            pathId: db.id,
            kind: item.kind,
            ref: item.ref,
            title: item.title,
            competency: item.competency,
            sortOrder: item.order,
            taskId,
            skillSlug,
          },
        });
      }
      count += 1;
    }
    return count;
  }

  private async toDetail(
    row: {
      slug: string;
      title: string;
      description: string;
      sortOrder: number;
      competenciesJson: unknown;
      items: {
        kind: string;
        ref: string;
        title: string;
        competency: string | null;
        sortOrder: number;
        taskId: string | null;
        skillSlug: string | null;
        task?: { slug: string } | null;
      }[];
    },
    user?: AuthUser | null,
  ): Promise<CareerPathDetail> {
    const solved = new Set<string>();
    if (user) {
      const rows = await this.prisma.submission.findMany({
        where: { userId: user.id, status: 'passed' },
        distinct: ['taskId'],
        select: { task: { select: { slug: true } } },
      });
      for (const r of rows) solved.add(r.task.slug);
    }

    const skillSlugs = [
      ...new Set(
        row.items
          .filter((item) => item.kind === 'skill')
          .map((item) => item.skillSlug ?? item.ref)
          .filter(Boolean),
      ),
    ];
    const skills = skillSlugs.length
      ? await this.prisma.skill.findMany({
          where: { slug: { in: skillSlugs } },
          select: { slug: true, track: { select: { slug: true } } },
        })
      : [];
    const trackBySkill = new Map(
      skills.map((skill) => [skill.slug, skill.track.slug]),
    );

    return {
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      competencies:
        (row.competenciesJson as CareerPathDetail['competencies']) ?? [],
      items: row.items.map((item) => {
        const skillSlug =
          item.kind === 'skill'
            ? (item.skillSlug ?? item.ref)
            : (item.skillSlug ?? undefined);
        return {
          kind: item.kind as 'skill' | 'task' | 'module',
          ref: item.ref,
          title: item.title,
          competency: item.competency ?? undefined,
          order: item.sortOrder,
          taskId: item.taskId ?? undefined,
          skillSlug,
          trackSlug: skillSlug ? trackBySkill.get(skillSlug) : undefined,
          completed: item.ref ? solved.has(item.ref) : false,
        };
      }),
    };
  }
}
