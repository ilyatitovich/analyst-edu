import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  BLOCK_ASSESSMENT_PASS_SCORE,
  CareerPathContentSchema,
  PublishPortfolioRequestSchema,
  type BlockProgressStatus,
  type CareerPathDetail,
  type CareerPathReadiness,
  type CareerPathSummary,
  type CompetencyReadiness,
  type PathBlockDetail,
  type PathBlockSummary,
  type PathEnrollment,
  type PortfolioArtifact,
  type PublishPortfolioRequest,
} from '@analyst-edu/shared';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { AuthUser } from '../auth/auth.types.js';
import { resolveContentRoot } from '../content/resolve-content-root.js';
import { PrismaService } from '../prisma/prisma.service.js';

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
  blocks: {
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
  }[];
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
    const block = row.blocks.find((b) => b.slug === blockSlug);
    if (!block) {
      throw new NotFoundException(`Block ${blockSlug} not found`);
    }

    const summaries = await this.buildBlockSummaries(row, user);
    const summary = summaries.find((b) => b.slug === blockSlug);
    if (!summary) {
      throw new NotFoundException(`Block ${blockSlug} not found`);
    }

    const skills = await this.skillProgressFor(block.skillSlugs, user?.id);
    const index = row.blocks.findIndex((b) => b.slug === blockSlug);
    let lastMistakes: PathBlockDetail['lastMistakes'];
    if (user) {
      const enrollment = await this.prisma.pathEnrollment.findUnique({
        where: {
          userId_pathId: { userId: user.id, pathId: row.id },
        },
      });
      if (enrollment) {
        const attempt = await this.prisma.blockAttempt.findFirst({
          where: { enrollmentId: enrollment.id, blockId: block.id },
          orderBy: { createdAt: 'desc' },
        });
        if (attempt?.mistakesJson && Array.isArray(attempt.mistakesJson)) {
          lastMistakes = attempt.mistakesJson as PathBlockDetail['lastMistakes'];
        }
      }
    }

    return {
      ...summary,
      pathSlug: row.slug,
      pathTitle: row.title,
      skills,
      previousBlockSlug: index > 0 ? row.blocks[index - 1]?.slug ?? null : null,
      nextBlockSlug:
        index >= 0 && index < row.blocks.length - 1
          ? (row.blocks[index + 1]?.slug ?? null)
          : null,
      lastMistakes,
    };
  }

  async enroll(slug: string, user: AuthUser): Promise<CareerPathDetail> {
    const row = await this.loadPath(slug);
    if (row.blocks.length === 0) {
      throw new BadRequestException(
        'This path does not support enrollment yet. Choose a block-based track.',
      );
    }
    const first = row.blocks[0];
    await this.prisma.pathEnrollment.upsert({
      where: { userId_pathId: { userId: user.id, pathId: row.id } },
      create: {
        userId: user.id,
        pathId: row.id,
        status: 'active',
        currentBlockSlug: first.slug,
      },
      update: {},
    });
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

    let nextTaskId: string | null = null;
    if (path.blocks.length > 0) {
      const current =
        path.blocks.find((b) => b.status === 'available' || b.status === 'in_progress') ??
        path.blocks.find((b) => b.status !== 'passed');
      if (current?.assessmentUnlocked && current.assessmentTaskSlug) {
        nextTaskId = current.assessmentTaskSlug;
      } else if (current) {
        const skills = await this.skillProgressFor(
          path.blocks.find((b) => b.slug === current.slug)
            ? (await this.loadPath(slug)).blocks.find((b) => b.slug === current.slug)
                ?.skillSlugs ?? []
            : [],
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

    const blocks = await this.prisma.careerPathBlock.findMany({
      where: { pathId: block.pathId },
      orderBy: { sortOrder: 'asc' },
    });
    const index = blocks.findIndex((b) => b.id === block.id);
    const next = index >= 0 ? blocks[index + 1] : undefined;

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

    const path = await this.prisma.careerPath.findUnique({
      where: { slug: input.pathSlug },
      include: { blocks: true, enrollments: { where: { userId: user.id } } },
    });
    if (!path || path.enrollments.length === 0) {
      throw new BadRequestException('Start the career track before publishing');
    }
    const allowedTaskIds = new Set(
      path.blocks.flatMap((b) => b.portfolioTaskIds),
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

      await this.prisma.careerPathBlock.deleteMany({ where: { pathId: db.id } });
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
        for (const slug of block.portfolio_tasks) {
          const task = await this.prisma.task.findUnique({
            where: { slug },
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
          },
        });
      }
      count += 1;
    }
    return count;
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
    let enrollment: PathEnrollment | null = null;
    if (user) {
      const enr = await this.prisma.pathEnrollment.findUnique({
        where: { userId_pathId: { userId: user.id, pathId: row.id } },
      });
      if (enr) {
        enrollment = {
          pathSlug: row.slug,
          status: enr.status === 'completed' ? 'completed' : 'active',
          currentBlockSlug: enr.currentBlockSlug,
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
      hasBlocks: row.blocks.length > 0,
      enrollment,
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

    const mastered = await this.masteredSkillSlugs(user?.id);
    const solved = await this.solvedTaskSlugs(user?.id);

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
      ...new Set(row.blocks.flatMap((b) => b.portfolioTaskIds)),
    ];
    if (allPortfolioIds.length) {
      const tasks = await this.prisma.task.findMany({
        where: { id: { in: allPortfolioIds } },
        select: { id: true, slug: true },
      });
      for (const t of tasks) portfolioSlugById.set(t.id, t.slug);
    }

    let previousPassed = true;
    return row.blocks.map((block, index) => {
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
        order: block.sortOrder,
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
    const path = await this.prisma.careerPath.findUnique({
      where: { slug: pathSlug },
      include: {
        blocks: { orderBy: { sortOrder: 'asc' } },
        enrollments: { where: { userId } },
      },
    });
    if (!path || path.enrollments.length === 0) return;
    const enrollment = path.enrollments[0];
    const current = path.blocks.find(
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

    const index = path.blocks.findIndex((b) => b.id === current.id);
    const next = path.blocks[index + 1];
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
