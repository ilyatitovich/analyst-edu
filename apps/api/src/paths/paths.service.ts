import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BLOCK_ASSESSMENT_PASS_SCORE,
  CareerPathContentSchema,
  DomainSpecializationContentSchema,
  EnrollPathRequestSchema,
  UpdatePathEnrollmentRequestSchema,
  PublishPortfolioRequestSchema,
  type BlockProgressStatus,
  type CareerPathDetail,
  type CareerPathReadiness,
  type CareerPathSummary,
  type CompetencyReadiness,
  type DomainSpecializationSummary,
  type EnrollPathRequest,
  type ExperienceLevel,
  type JourneySummary,
  type PathBlockDetail,
  type PathBlockSummary,
  type PathEnrollment,
  type PathEnrollmentStatus,
  type PortfolioArtifact,
  type PublishPortfolioRequest,
  type UpdatePathEnrollmentRequest,
} from '@analyst-edu/shared';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { AuthUser } from '../auth/auth.types.js';
import { resolveContentRoot } from '../content/resolve-content-root.js';
import { PrismaService } from '../prisma/prisma.service.js';

type PathBlockRow = {
  id: string;
  slug: string;
  title: string;
  description: string;
  competency: string | null;
  sortOrder: number;
  skillSlugs: string[];
  assessmentTaskId: string | null;
  assessmentTask: { slug: string } | null;
  portfolioTaskIds: string[];
  masteryRequired: number | null;
  domainSlug: string | null;
};

type PathRow = {
  id: string;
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
  }[];
  blocks: PathBlockRow[];
};

type DomainMeta = {
  slug: string;
  title: string;
  insertAfter: string;
  portfolioTaskIds: string[];
  portfolioTaskSlugs: string[];
};

@Injectable()
export class PathsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<CareerPathSummary[]> {
    const rows = await this.prisma.careerPath.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { blocks: true } } },
    });
    return rows.map((row) => ({
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      competencies: (row.competenciesJson as CareerPathSummary['competencies']) ?? [],
      hasBlocks: row._count.blocks > 0,
    }));
  }

  async get(slug: string, user?: AuthUser | null): Promise<CareerPathDetail> {
    const row = await this.loadPath(slug);
    return this.toDetail(row, user);
  }

  async getBlock(
    pathSlug: string,
    blockSlug: string,
    user?: AuthUser | null,
  ): Promise<PathBlockDetail> {
    const row = await this.loadPath(pathSlug);
    const enrollment = user
      ? await this.prisma.pathEnrollment.findUnique({
          where: { userId_pathId: { userId: user.id, pathId: row.id } },
        })
      : null;
    const composed = await this.composeBlocks(row, enrollment?.domainSlug ?? null);
    const block = composed.find((b) => b.slug === blockSlug);
    if (!block) {
      throw new NotFoundException(`Block ${blockSlug} not found`);
    }

    const summaries = await this.buildBlockSummaries(row, user);
    const summary = summaries.find((b) => b.slug === blockSlug);
    if (!summary) {
      throw new NotFoundException(`Block ${blockSlug} not found`);
    }

    const skills = await this.skillProgressFor(block.skillSlugs, user?.id);
    const index = composed.findIndex((b) => b.slug === blockSlug);
    let lastMistakes: PathBlockDetail['lastMistakes'];
    if (enrollment) {
      const attempt = await this.prisma.blockAttempt.findFirst({
        where: { enrollmentId: enrollment.id, blockId: block.id },
        orderBy: { createdAt: 'desc' },
      });
      if (attempt?.mistakesJson && Array.isArray(attempt.mistakesJson)) {
        lastMistakes = attempt.mistakesJson as PathBlockDetail['lastMistakes'];
      }
    }

    return {
      ...summary,
      pathSlug: row.slug,
      pathTitle: row.title,
      skills,
      previousBlockSlug: index > 0 ? composed[index - 1]?.slug ?? null : null,
      nextBlockSlug:
        index >= 0 && index < composed.length - 1
          ? (composed[index + 1]?.slug ?? null)
          : null,
      lastMistakes,
    };
  }

  async listDomains(role?: string): Promise<DomainSpecializationSummary[]> {
    const rows = await this.prisma.domainSpecialization.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    const filtered = role
      ? rows.filter((row) => row.roles.includes(role))
      : rows;
    const outlines = await this.domainBlockOutlines(
      filtered.map((row) => row.slug),
      role,
    );
    return filtered.map((row) =>
      this.toDomainSummary(row, outlines.get(row.slug) ?? []),
    );
  }

  async listJourneys(user: AuthUser): Promise<JourneySummary[]> {
    const me = await this.prisma.user.findUnique({
      where: { id: user.id },
      select: { focusedPathSlug: true },
    });
    const enrollments = await this.prisma.pathEnrollment.findMany({
      where: { userId: user.id },
      include: { path: { select: { slug: true, title: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    const domainTitles = new Map(
      (
        await this.prisma.domainSpecialization.findMany({
          select: { slug: true, title: true },
        })
      ).map((d) => [d.slug, d.title]),
    );

    const journeys: JourneySummary[] = [];
    for (const enr of enrollments) {
      const detail = await this.get(enr.path.slug, user);
      const continueBlock =
        detail.blocks.find(
          (b) => b.status === 'in_progress' || b.status === 'available',
        ) ?? detail.blocks[0];
      let nextTaskId: string | null = null;
      try {
        const ready = await this.readiness(enr.path.slug, user);
        nextTaskId = ready.nextTaskId;
      } catch {
        nextTaskId = null;
      }
      journeys.push({
        pathSlug: enr.path.slug,
        pathTitle: enr.path.title,
        status: this.normalizeStatus(enr.status),
        domainSlug: enr.domainSlug,
        domainTitle: enr.domainSlug
          ? (domainTitles.get(enr.domainSlug) ?? enr.domainSlug)
          : null,
        experienceLevel: this.normalizeExperience(enr.experienceLevel),
        currentBlockSlug: enr.currentBlockSlug,
        focused: me?.focusedPathSlug === enr.path.slug,
        nextTaskId,
        continueBlockSlug: continueBlock?.slug ?? null,
      });
    }
    return journeys;
  }

  async enroll(
    slug: string,
    user: AuthUser,
    body?: unknown,
  ): Promise<CareerPathDetail> {
    const input = EnrollPathRequestSchema.parse(body ?? {});
    const row = await this.loadPath(slug);
    const coreBlocks = row.blocks.filter((b) => !b.domainSlug);
    if (coreBlocks.length === 0) {
      throw new BadRequestException(
        'This path does not support enrollment yet. Choose a block-based track.',
      );
    }

    const available = await this.domainsForRole(slug);
    const existing = await this.prisma.pathEnrollment.findUnique({
      where: { userId_pathId: { userId: user.id, pathId: row.id } },
    });

    if (!existing && available.length > 0 && !input.domainSlug) {
      throw new BadRequestException(
        'Choose an industry domain to personalize this career path.',
      );
    }

    let domainSlug = existing?.domainSlug ?? null;
    let experienceLevel = existing?.experienceLevel ?? null;

    if (input.domainSlug) {
      const domain = available.find((d) => d.slug === input.domainSlug);
      if (!domain) {
        throw new BadRequestException(
          `Domain ${input.domainSlug} is not available for this path`,
        );
      }
      domainSlug = domain.slug;
    }
    if (input.experienceLevel) {
      experienceLevel = input.experienceLevel;
    }

    const composed = await this.composeBlocks(row, domainSlug);
    const first = composed[0];
    if (!first) {
      throw new BadRequestException('Path has no blocks to enroll in');
    }

    if (existing) {
      const stillOnFoundations =
        !existing.currentBlockSlug ||
        coreBlocks.some((b) => b.slug === existing.currentBlockSlug);
      await this.prisma.pathEnrollment.update({
        where: { id: existing.id },
        data: {
          status: 'active',
          domainSlug,
          experienceLevel,
          completedAt: null,
          ...(input.domainSlug && stillOnFoundations
            ? { currentBlockSlug: first.slug }
            : {}),
        },
      });
    } else {
      await this.prisma.pathEnrollment.create({
        data: {
          userId: user.id,
          pathId: row.id,
          status: 'active',
          currentBlockSlug: first.slug,
          domainSlug,
          experienceLevel,
        },
      });
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { focusedPathSlug: slug },
    });

    return this.toDetail(row, user);
  }

  async updateEnrollment(
    slug: string,
    user: AuthUser,
    body: unknown,
  ): Promise<CareerPathDetail> {
    const input = UpdatePathEnrollmentRequestSchema.parse(body);
    const row = await this.loadPath(slug);
    const existing = await this.prisma.pathEnrollment.findUnique({
      where: { userId_pathId: { userId: user.id, pathId: row.id } },
    });
    if (!existing) {
      throw new BadRequestException('Enroll in this path before updating it');
    }

    if (input.domainSlug || input.experienceLevel) {
      return this.enroll(slug, user, {
        domainSlug: input.domainSlug,
        experienceLevel: input.experienceLevel,
      } satisfies EnrollPathRequest);
    }

    if (input.status) {
      await this.prisma.pathEnrollment.update({
        where: { id: existing.id },
        data: {
          status: input.status,
          ...(input.status === 'active' ? { completedAt: null } : {}),
        },
      });
    }

    if (input.focus) {
      await this.prisma.user.update({
        where: { id: user.id },
        data: { focusedPathSlug: slug },
      });
      if (existing.status === 'paused') {
        await this.prisma.pathEnrollment.update({
          where: { id: existing.id },
          data: { status: 'active' },
        });
      }
    }

    return this.toDetail(row, user);
  }

  async pause(slug: string, user: AuthUser): Promise<CareerPathDetail> {
    return this.updateEnrollment(slug, user, { status: 'paused' });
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

    let nextTaskId: string | null = null;
    if (path.blocks.length > 0) {
      const current =
        path.blocks.find((b) => b.status === 'available' || b.status === 'in_progress') ??
        path.blocks.find((b) => b.status !== 'passed');
      if (current?.assessmentUnlocked && current.assessmentTaskSlug) {
        nextTaskId = current.assessmentTaskSlug;
      } else if (current) {
        const row = await this.loadPath(slug);
        const composed = await this.composeBlocks(
          row,
          path.enrollment?.domainSlug ?? null,
        );
        const skills = await this.skillProgressFor(
          composed.find((b) => b.slug === current.slug)?.skillSlugs ?? [],
          user.id,
        );
        const nextSkill = skills.find((s) => !s.mastered);
        if (nextSkill) {
          nextTaskId = await this.firstUnsolvedTaskInSkill(
            nextSkill.slug,
            solved,
          );
        }
      }
    } else {
      const nextItem = path.items.find((item) => !item.completed);
      nextTaskId = await this.resolveNextTaskSlug(nextItem, solved);
    }

    return {
      slug: path.slug,
      title: path.title,
      overall,
      competencies,
      nextTaskId,
      weakestCompetency: weakest,
    };
  }

  /**
   * Called when a mock attempt finishes — records block attempts and advances enrollment.
   */
  async onAssessmentFinished(
    userId: string,
    assessmentTaskSlug: string,
    mockAttemptId: string,
    score: number,
    results: { taskId: string; passed: boolean; tags?: string[] }[],
  ): Promise<void> {
    const assessmentTask = await this.prisma.task.findUnique({
      where: { slug: assessmentTaskSlug },
      select: { id: true },
    });
    if (!assessmentTask) return;

    const block = await this.prisma.careerPathBlock.findFirst({
      where: { assessmentTaskId: assessmentTask.id },
      include: { path: true },
    });
    if (!block) return;

    const enrollment = await this.prisma.pathEnrollment.findUnique({
      where: {
        userId_pathId: { userId, pathId: block.pathId },
      },
    });
    if (!enrollment) return;

    const passed = score >= BLOCK_ASSESSMENT_PASS_SCORE;
    await this.prisma.blockAttempt.create({
      data: {
        enrollmentId: enrollment.id,
        blockId: block.id,
        mockAttemptId,
        passed,
        score,
        mistakesJson: results.filter((r) => !r.passed),
      },
    });

    if (!passed) return;

    const pathRow = await this.loadPath(block.path.slug);
    const composed = await this.composeBlocks(pathRow, enrollment.domainSlug);
    const index = composed.findIndex((b) => b.id === block.id);
    const next = index >= 0 ? composed[index + 1] : undefined;

    if (next) {
      await this.prisma.pathEnrollment.update({
        where: { id: enrollment.id },
        data: { currentBlockSlug: next.slug, status: 'active' },
      });
    } else {
      await this.prisma.pathEnrollment.update({
        where: { id: enrollment.id },
        data: {
          status: 'completed',
          completedAt: new Date(),
          currentBlockSlug: block.slug,
        },
      });
    }
  }

  async publishArtifact(
    user: AuthUser,
    body: PublishPortfolioRequest,
  ): Promise<PortfolioArtifact> {
    const input = PublishPortfolioRequestSchema.parse(body);
    const task = await this.prisma.task.findUnique({
      where: { slug: input.taskId },
      select: { id: true, slug: true, title: true, kind: true },
    });
    if (!task) {
      throw new NotFoundException(`Task ${input.taskId} not found`);
    }

    const pathRow = await this.loadPath(input.pathSlug);
    const enrollment = await this.prisma.pathEnrollment.findUnique({
      where: { userId_pathId: { userId: user.id, pathId: pathRow.id } },
    });
    if (!enrollment) {
      throw new BadRequestException('Start the career track before publishing');
    }
    const composed = await this.composeBlocks(pathRow, enrollment.domainSlug);
    const allowedTaskIds = new Set(
      composed.flatMap((b) => b.portfolioTaskIds),
    );
    if (!allowedTaskIds.has(task.id)) {
      throw new BadRequestException(
        'This task is not a portfolio case for the selected track',
      );
    }

    // Rubric projects are publishable once enrolled (no auto-grader).
    // Notebooks / katas / quizzes require a passed submission.
    if (task.kind !== 'project') {
      const solved = await this.prisma.userTaskSolve.findUnique({
        where: { userId_taskId: { userId: user.id, taskId: task.id } },
      });
      const passed =
        Boolean(solved) ||
        Boolean(
          await this.prisma.submission.findFirst({
            where: {
              userId: user.id,
              taskId: task.id,
              status: 'passed',
            },
            select: { id: true },
          }),
        );
      if (!passed) {
        throw new BadRequestException(
          'Complete the portfolio task before publishing',
        );
      }
    }

    const row = await this.prisma.portfolioArtifact.upsert({
      where: { userId_taskId: { userId: user.id, taskId: task.id } },
      create: {
        userId: user.id,
        pathSlug: input.pathSlug,
        taskId: task.id,
        title: input.title ?? task.title,
        summary: input.summary,
        notebookId: input.notebookId,
        visibility: 'public',
      },
      update: {
        pathSlug: input.pathSlug,
        title: input.title ?? task.title,
        summary: input.summary,
        notebookId: input.notebookId,
        publishedAt: new Date(),
        visibility: 'public',
      },
    });

    await this.maybeAdvancePortfolioBlock(user.id, input.pathSlug, task.slug);

    return {
      id: row.id,
      pathSlug: row.pathSlug,
      taskId: task.slug,
      title: row.title,
      summary: row.summary,
      notebookId: row.notebookId,
      visibility: row.visibility,
      publishedAt: row.publishedAt.toISOString(),
    };
  }

  async listPortfolioForUser(userId: string): Promise<PortfolioArtifact[]> {
    const rows = await this.prisma.portfolioArtifact.findMany({
      where: { userId, visibility: 'public' },
      orderBy: { publishedAt: 'desc' },
      include: { task: { select: { slug: true } } },
    });
    return rows.map((row) => ({
      id: row.id,
      pathSlug: row.pathSlug,
      taskId: row.task.slug,
      title: row.title,
      summary: row.summary,
      notebookId: row.notebookId,
      visibility: row.visibility,
      publishedAt: row.publishedAt.toISOString(),
    }));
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

      await this.prisma.careerPathBlock.deleteMany({
        where: { pathId: db.id, domainSlug: null },
      });
      for (const block of path.blocks) {
        let assessmentTaskId: string | null = null;
        if (block.assessment) {
          const task = await this.prisma.task.findUnique({
            where: { slug: block.assessment },
            select: { id: true },
          });
          assessmentTaskId = task?.id ?? null;
        }
        const portfolioTaskIds: string[] = [];
        for (const taskSlug of block.portfolio_tasks) {
          const task = await this.prisma.task.findUnique({
            where: { slug: taskSlug },
            select: { id: true },
          });
          if (task) portfolioTaskIds.push(task.id);
        }
        await this.prisma.careerPathBlock.create({
          data: {
            pathId: db.id,
            slug: block.slug,
            title: block.title,
            description: block.description,
            competency: block.competency,
            sortOrder: block.order,
            skillSlugs: block.skills,
            assessmentTaskId,
            portfolioTaskIds,
            masteryRequired: block.mastery_required ?? null,
            domainSlug: null,
          },
        });
      }
      count += 1;
    }

    await this.syncDomainsFromContent(root);
    return count;
  }

  private async syncDomainsFromContent(root: string): Promise<void> {
    const dir = join(root, 'domain-specializations');
    let files: string[] = [];
    try {
      files = (await readdir(dir)).filter((f) => /\.ya?ml$/i.test(f));
    } catch {
      return;
    }

    const seen = new Set<string>();
    for (const file of files) {
      const raw = parseYaml(await readFile(join(dir, file), 'utf8'));
      const domain = DomainSpecializationContentSchema.parse(raw);
      seen.add(domain.slug);

      const portfolioTaskIds: string[] = [];
      for (const taskSlug of domain.portfolio_tasks) {
        const task = await this.prisma.task.findUnique({
          where: { slug: taskSlug },
          select: { id: true },
        });
        if (task) portfolioTaskIds.push(task.id);
      }

      await this.prisma.domainSpecialization.upsert({
        where: { slug: domain.slug },
        create: {
          slug: domain.slug,
          title: domain.title,
          description: domain.description,
          roles: domain.roles,
          dataset: domain.dataset ?? null,
          metricSlugs: domain.metric_slugs,
          insertAfter: domain.insert_after,
          portfolioTaskIds,
          portfolioTaskSlugs: domain.portfolio_tasks,
          sortOrder: domain.order,
        },
        update: {
          title: domain.title,
          description: domain.description,
          roles: domain.roles,
          dataset: domain.dataset ?? null,
          metricSlugs: domain.metric_slugs,
          insertAfter: domain.insert_after,
          portfolioTaskIds,
          portfolioTaskSlugs: domain.portfolio_tasks,
          sortOrder: domain.order,
        },
      });

      for (const roleSlug of domain.roles) {
        const path = await this.prisma.careerPath.findUnique({
          where: { slug: roleSlug },
          select: { id: true },
        });
        if (!path) continue;

        await this.prisma.careerPathBlock.deleteMany({
          where: { pathId: path.id, domainSlug: domain.slug },
        });

        for (const block of domain.blocks) {
          let assessmentTaskId: string | null = null;
          if (block.assessment) {
            const task = await this.prisma.task.findUnique({
              where: { slug: block.assessment },
              select: { id: true },
            });
            assessmentTaskId = task?.id ?? null;
          }
          const blockPortfolioIds: string[] = [];
          for (const taskSlug of block.portfolio_tasks) {
            const task = await this.prisma.task.findUnique({
              where: { slug: taskSlug },
              select: { id: true },
            });
            if (task) blockPortfolioIds.push(task.id);
          }
          await this.prisma.careerPathBlock.create({
            data: {
              pathId: path.id,
              slug: block.slug,
              title: block.title,
              description: block.description,
              competency: block.competency,
              sortOrder: block.order,
              skillSlugs: block.skills,
              assessmentTaskId,
              portfolioTaskIds: blockPortfolioIds,
              masteryRequired: block.mastery_required ?? null,
              domainSlug: domain.slug,
            },
          });
        }
      }
    }

    const stale = await this.prisma.domainSpecialization.findMany({
      where: { slug: { notIn: [...seen] } },
      select: { slug: true },
    });
    for (const row of stale) {
      await this.prisma.careerPathBlock.deleteMany({
        where: { domainSlug: row.slug },
      });
      await this.prisma.domainSpecialization.delete({
        where: { slug: row.slug },
      });
    }
  }

  private async loadPath(slug: string): Promise<PathRow> {
    const row = await this.prisma.careerPath.findUnique({
      where: { slug },
      include: {
        items: { orderBy: { sortOrder: 'asc' } },
        blocks: {
          orderBy: { sortOrder: 'asc' },
          include: { assessmentTask: { select: { slug: true } } },
        },
      },
    });
    if (!row) {
      throw new NotFoundException(`Path ${slug} not found`);
    }
    return row;
  }

  private async toDetail(
    row: PathRow,
    user?: AuthUser | null,
  ): Promise<CareerPathDetail> {
    const masteredSkills = await this.masteredSkillSlugs(user?.id);
    const solved = await this.solvedTaskSlugs(user?.id);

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

    const blocks = await this.buildBlockSummaries(row, user);
    const availableDomains = await this.domainsForRole(row.slug);
    let enrollment: PathEnrollment | null = null;
    if (user) {
      const enr = await this.prisma.pathEnrollment.findUnique({
        where: { userId_pathId: { userId: user.id, pathId: row.id } },
      });
      if (enr) {
        const domainTitle = enr.domainSlug
          ? (availableDomains.find((d) => d.slug === enr.domainSlug)?.title ??
            enr.domainSlug)
          : null;
        enrollment = {
          pathSlug: row.slug,
          status: this.normalizeStatus(enr.status),
          currentBlockSlug: enr.currentBlockSlug,
          domainSlug: enr.domainSlug,
          domainTitle,
          experienceLevel: this.normalizeExperience(enr.experienceLevel),
          startedAt: enr.startedAt.toISOString(),
          completedAt: enr.completedAt?.toISOString() ?? null,
        };
      }
    }

    return {
      slug: row.slug,
      title: row.title,
      description: row.description,
      sortOrder: row.sortOrder,
      competencies:
        (row.competenciesJson as CareerPathDetail['competencies']) ?? [],
      hasBlocks: row.blocks.some((b) => !b.domainSlug),
      enrollment,
      requiresDomain: availableDomains.length > 0,
      availableDomains,
      blocks,
      items: row.items.map((item) => {
        const skillSlug =
          item.kind === 'skill'
            ? (item.skillSlug ?? item.ref)
            : (item.skillSlug ?? undefined);
        const completed =
          item.kind === 'skill'
            ? Boolean(skillSlug && masteredSkills.has(skillSlug))
            : item.kind === 'task'
              ? solved.has(item.ref)
              : false;
        return {
          kind: item.kind as 'skill' | 'task' | 'module',
          ref: item.ref,
          title: item.title,
          competency: item.competency ?? undefined,
          order: item.sortOrder,
          taskId: item.taskId ?? undefined,
          skillSlug,
          trackSlug: skillSlug ? trackBySkill.get(skillSlug) : undefined,
          completed,
        };
      }),
    };
  }

  private async buildBlockSummaries(
    row: PathRow,
    user?: AuthUser | null,
  ): Promise<PathBlockSummary[]> {
    const enrollment = user
      ? await this.prisma.pathEnrollment.findUnique({
          where: { userId_pathId: { userId: user.id, pathId: row.id } },
        })
      : null;

    const composed = await this.composeBlocks(
      row,
      enrollment?.domainSlug ?? null,
    );

    const mastered = await this.masteredSkillSlugs(user?.id);

    const passedBlockIds = new Set<string>();
    const scores = new Map<string, number>();
    if (enrollment) {
      const attempts = await this.prisma.blockAttempt.findMany({
        where: { enrollmentId: enrollment.id, passed: true },
        orderBy: { createdAt: 'desc' },
      });
      for (const attempt of attempts) {
        if (!passedBlockIds.has(attempt.blockId)) {
          passedBlockIds.add(attempt.blockId);
          if (attempt.score != null) scores.set(attempt.blockId, attempt.score);
        }
      }
    }

    const portfolioByTaskId = new Map<string, boolean>();
    if (user) {
      const artifacts = await this.prisma.portfolioArtifact.findMany({
        where: { userId: user.id, pathSlug: row.slug },
        select: { taskId: true },
      });
      for (const a of artifacts) portfolioByTaskId.set(a.taskId, true);
    }

    const portfolioSlugById = new Map<string, string>();
    const allPortfolioIds = [
      ...new Set(composed.flatMap((b) => b.portfolioTaskIds)),
    ];
    if (allPortfolioIds.length) {
      const tasks = await this.prisma.task.findMany({
        where: { id: { in: allPortfolioIds } },
        select: { id: true, slug: true },
      });
      for (const t of tasks) portfolioSlugById.set(t.id, t.slug);
    }

    let previousPassed = true;
    return composed.map((block, index) => {
      const skillsTotal = block.skillSlugs.length;
      const skillsMastered = block.skillSlugs.filter((s) =>
        mastered.has(s),
      ).length;
      const masteryGate =
        block.masteryRequired != null
          ? skillsMastered >= Math.min(block.masteryRequired, Math.max(skillsTotal, 1))
          : skillsTotal === 0 || skillsMastered >= skillsTotal;

      const portfolioSlugs = block.portfolioTaskIds
        .map((id) => portfolioSlugById.get(id))
        .filter((s): s is string => Boolean(s));
      const portfolioCompleted = block.portfolioTaskIds.filter((id) =>
        portfolioByTaskId.has(id),
      ).length;
      const portfolioDone =
        block.portfolioTaskIds.length === 0 ||
        portfolioCompleted >= block.portfolioTaskIds.length;

      const assessmentPassed = passedBlockIds.has(block.id);
      const effectivePassed =
        assessmentPassed ||
        (block.portfolioTaskIds.length > 0 &&
          !block.assessmentTask &&
          portfolioDone);

      const unlocked = Boolean(enrollment) && previousPassed;
      let status: BlockProgressStatus;
      if (!enrollment) {
        status = index === 0 ? 'available' : 'locked';
      } else if (effectivePassed) {
        status = 'passed';
      } else if (unlocked) {
        status =
          enrollment.currentBlockSlug === block.slug
            ? 'in_progress'
            : 'available';
      } else {
        status = 'locked';
      }

      const assessmentReady =
        Boolean(block.assessmentTask) &&
        unlocked &&
        masteryGate &&
        (block.portfolioTaskIds.length === 0 || portfolioDone);

      previousPassed = previousPassed && effectivePassed;

      return {
        slug: block.slug,
        title: block.title,
        description: block.description,
        competency: block.competency ?? undefined,
        order: index + 1,
        status,
        skillsMastered,
        skillsTotal,
        assessmentUnlocked: assessmentReady,
        assessmentTaskSlug: block.assessmentTask?.slug,
        assessmentPassed: effectivePassed,
        assessmentScore: scores.get(block.id) ?? null,
        portfolioTaskSlugs: portfolioSlugs,
        portfolioCompleted,
        portfolioTotal: block.portfolioTaskIds.length,
      };
    });
  }

  private async composeBlocks(
    row: PathRow,
    domainSlug: string | null,
  ): Promise<PathBlockRow[]> {
    const core = row.blocks
      .filter((b) => !b.domainSlug)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (!domainSlug) {
      return core;
    }

    const domain = await this.prisma.domainSpecialization.findUnique({
      where: { slug: domainSlug },
    });
    const domainBlocks = row.blocks
      .filter((b) => b.domainSlug === domainSlug)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (!domain || domainBlocks.length === 0) {
      return core.map((block) =>
        this.applyPortfolioOverride(block, domain ?? null),
      );
    }

    const result: PathBlockRow[] = [];
    let inserted = false;
    for (const block of core) {
      result.push(this.applyPortfolioOverride(block, domain));
      if (block.slug === domain.insertAfter) {
        result.push(...domainBlocks);
        inserted = true;
      }
    }
    if (!inserted) {
      result.push(...domainBlocks);
    }
    return result;
  }

  private applyPortfolioOverride(
    block: PathBlockRow,
    domain: DomainMeta | null,
  ): PathBlockRow {
    if (
      !domain ||
      block.portfolioTaskIds.length === 0 ||
      domain.portfolioTaskIds.length === 0
    ) {
      return block;
    }
    return { ...block, portfolioTaskIds: [...domain.portfolioTaskIds] };
  }

  private async domainsForRole(
    roleSlug: string,
  ): Promise<DomainSpecializationSummary[]> {
    const rows = await this.prisma.domainSpecialization.findMany({
      orderBy: { sortOrder: 'asc' },
    });
    const filtered = rows.filter((row) => row.roles.includes(roleSlug));
    const outlines = await this.domainBlockOutlines(
      filtered.map((row) => row.slug),
      roleSlug,
    );
    return filtered.map((row) =>
      this.toDomainSummary(row, outlines.get(row.slug) ?? []),
    );
  }

  private async domainBlockOutlines(
    domainSlugs: string[],
    roleSlug?: string,
  ): Promise<Map<string, { slug: string; title: string }[]>> {
    const map = new Map<string, { slug: string; title: string }[]>();
    if (domainSlugs.length === 0) return map;
    const blocks = await this.prisma.careerPathBlock.findMany({
      where: {
        domainSlug: { in: domainSlugs },
        ...(roleSlug ? { path: { slug: roleSlug } } : {}),
      },
      orderBy: { sortOrder: 'asc' },
      select: { domainSlug: true, slug: true, title: true },
    });
    for (const block of blocks) {
      if (!block.domainSlug) continue;
      const list = map.get(block.domainSlug) ?? [];
      list.push({ slug: block.slug, title: block.title });
      map.set(block.domainSlug, list);
    }
    return map;
  }

  private toDomainSummary(
    row: {
      slug: string;
      title: string;
      description: string;
      roles: string[];
      dataset: string | null;
      metricSlugs: string[];
      insertAfter: string;
      portfolioTaskSlugs: string[];
      sortOrder: number;
    },
    blockOutline: { slug: string; title: string }[] = [],
  ): DomainSpecializationSummary {
    return {
      slug: row.slug,
      title: row.title,
      description: row.description,
      roles: row.roles,
      dataset: row.dataset,
      metricSlugs: row.metricSlugs,
      insertAfter: row.insertAfter,
      portfolioTaskSlugs: row.portfolioTaskSlugs,
      sortOrder: row.sortOrder,
      blockOutline,
    };
  }

  private normalizeStatus(status: string): PathEnrollmentStatus {
    if (status === 'completed' || status === 'paused') return status;
    return 'active';
  }

  private normalizeExperience(
    value: string | null | undefined,
  ): ExperienceLevel | null {
    if (
      value === 'beginner' ||
      value === 'intermediate' ||
      value === 'advanced'
    ) {
      return value;
    }
    return null;
  }

  private async skillProgressFor(
    skillSlugs: string[],
    userId?: string,
  ): Promise<PathBlockDetail['skills']> {
    if (skillSlugs.length === 0) return [];
    const skills = await this.prisma.skill.findMany({
      where: { slug: { in: skillSlugs } },
      select: {
        slug: true,
        title: true,
        masteryKataCount: true,
        track: { select: { slug: true } },
        _count: {
          select: {
            tasks: {
              where: { kind: { in: ['kata', 'quiz'] } },
            },
          },
        },
      },
    });
    const bySlug = new Map(skills.map((s) => [s.slug, s]));
    const progress = userId
      ? await this.prisma.userSkillProgress.findMany({
          where: {
            userId,
            skill: { slug: { in: skillSlugs } },
          },
          select: {
            mastered: true,
            solvedKataCount: true,
            skill: { select: { slug: true } },
          },
        })
      : [];
    const progressBySlug = new Map(
      progress.map((p) => [p.skill.slug, p]),
    );

    return skillSlugs.map((slug) => {
      const skill = bySlug.get(slug);
      const prog = progressBySlug.get(slug);
      return {
        slug,
        title: skill?.title ?? slug,
        trackSlug: skill?.track.slug,
        mastered: prog?.mastered ?? false,
        solvedKataCount: prog?.solvedKataCount ?? 0,
        masteryKataCount: skill?.masteryKataCount ?? 5,
        taskCount: skill?._count.tasks ?? 0,
      };
    });
  }

  private async masteredSkillSlugs(userId?: string): Promise<Set<string>> {
    if (!userId) return new Set();
    const rows = await this.prisma.userSkillProgress.findMany({
      where: { userId, mastered: true },
      select: { skill: { select: { slug: true } } },
    });
    return new Set(rows.map((r) => r.skill.slug));
  }

  private async solvedTaskSlugs(userId?: string): Promise<Set<string>> {
    if (!userId) return new Set();
    const rows = await this.prisma.submission.findMany({
      where: { userId, status: 'passed' },
      distinct: ['taskId'],
      select: { task: { select: { slug: true } } },
    });
    return new Set(rows.map((r) => r.task.slug));
  }

  private async firstUnsolvedTaskInSkill(
    skillSlug: string,
    solved: Set<string>,
  ): Promise<string | null> {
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
      return this.firstUnsolvedTaskInSkill(skillSlug, solved);
    }

    return null;
  }

  private async maybeAdvancePortfolioBlock(
    userId: string,
    pathSlug: string,
    _taskSlug: string,
  ): Promise<void> {
    const pathRow = await this.loadPath(pathSlug);
    const enrollment = await this.prisma.pathEnrollment.findUnique({
      where: { userId_pathId: { userId, pathId: pathRow.id } },
    });
    if (!enrollment) return;

    const composed = await this.composeBlocks(pathRow, enrollment.domainSlug);
    const current = composed.find(
      (b) => b.slug === enrollment.currentBlockSlug,
    );
    if (!current || current.assessmentTaskId) return;
    if (current.portfolioTaskIds.length === 0) return;

    const artifacts = await this.prisma.portfolioArtifact.findMany({
      where: { userId, pathSlug, taskId: { in: current.portfolioTaskIds } },
      select: { taskId: true },
    });
    if (artifacts.length < current.portfolioTaskIds.length) return;

    await this.prisma.blockAttempt.create({
      data: {
        enrollmentId: enrollment.id,
        blockId: current.id,
        passed: true,
        score: 1,
        mistakesJson: [],
      },
    });

    const index = composed.findIndex((b) => b.id === current.id);
    const next = composed[index + 1];
    if (next) {
      await this.prisma.pathEnrollment.update({
        where: { id: enrollment.id },
        data: { currentBlockSlug: next.slug },
      });
    } else {
      await this.prisma.pathEnrollment.update({
        where: { id: enrollment.id },
        data: {
          status: 'completed',
          completedAt: new Date(),
        },
      });
    }
  }
}
