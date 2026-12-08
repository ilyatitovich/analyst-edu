import { Injectable, Logger } from '@nestjs/common';
import type { Task } from '@analyst-edu/shared';
import { PrismaService } from '../prisma/prisma.service.js';
import { DATASET_CATALOG } from './dataset-catalog.js';
import { loadContentTasks } from './load-content-tasks.js';
import { loadMetrics } from './load-metrics.js';
import { loadTracks } from './load-tracks.js';
import { resolveContentRoot } from './resolve-content-root.js';
import type {
  CheckMode,
  Dialect as PrismaDialect,
  TaskKind,
  TaskRuntime,
} from '../generated/prisma/client.js';

export interface ContentSyncSummary {
  contentRoot: string;
  tracks: number;
  skills: number;
  tasks: number;
  metrics: number;
  datasets: number;
}

@Injectable()
export class ContentSyncService {
  private readonly logger = new Logger(ContentSyncService.name);

  constructor(private readonly prisma: PrismaService) {}

  async sync(contentRoot?: string): Promise<ContentSyncSummary> {
    const root = contentRoot ?? (await resolveContentRoot());
    this.logger.log(`Syncing content from ${root}`);

    const [{ tracks }, tasks, metrics] = await Promise.all([
      loadTracks(root),
      loadContentTasks(root),
      loadMetrics(root),
    ]);

    await this.syncDatasets();

    const skillIdBySlug = new Map<string, string>();
    let skillCount = 0;

    for (const track of tracks) {
      const dbTrack = await this.prisma.track.upsert({
        where: { slug: track.slug },
        create: {
          slug: track.slug,
          title: track.title,
          description: track.description,
          sortOrder: track.order,
          unlocked: track.unlocked,
        },
        update: {
          title: track.title,
          description: track.description,
          sortOrder: track.order,
          unlocked: track.unlocked,
        },
      });

      for (const skill of track.skills) {
        const dbSkill = await this.prisma.skill.upsert({
          where: { slug: skill.slug },
          create: {
            slug: skill.slug,
            title: skill.title,
            description: skill.description,
            theoryMd: skill.theory,
            sortOrder: skill.order,
            masteryKataCount: skill.mastery_kata_count,
            hardDifficultyMin: skill.hard_difficulty_min,
            trackId: dbTrack.id,
          },
          update: {
            title: skill.title,
            description: skill.description,
            theoryMd: skill.theory,
            sortOrder: skill.order,
            masteryKataCount: skill.mastery_kata_count,
            hardDifficultyMin: skill.hard_difficulty_min,
            trackId: dbTrack.id,
          },
        });
        skillIdBySlug.set(skill.slug, dbSkill.id);
        skillCount += 1;
      }
    }

    for (const track of tracks) {
      for (const skill of track.skills) {
        const skillId = skillIdBySlug.get(skill.slug);
        if (!skillId) {
          continue;
        }
        await this.prisma.skillPrereq.deleteMany({ where: { skillId } });
        for (const prereqSlug of skill.prerequisites) {
          const prerequisiteId = skillIdBySlug.get(prereqSlug);
          if (!prerequisiteId) {
            throw new Error(
              `Unknown prerequisite "${prereqSlug}" for skill "${skill.slug}"`,
            );
          }
          await this.prisma.skillPrereq.create({
            data: { skillId, prerequisiteId },
          });
        }
      }
    }

    const datasetIdBySlug = new Map(
      (
        await this.prisma.dataset.findMany({ select: { id: true, slug: true } })
      ).map((row) => [row.slug, row.id] as const),
    );

    let taskCount = 0;
    for (const { task } of tasks) {
      await this.upsertTask(task, skillIdBySlug, datasetIdBySlug);
      taskCount += 1;
    }

    await this.syncProjectSteps(
      tasks.filter(({ task }) => task.kind === 'project').map(({ task }) => task.id),
    );

    await this.syncMockSteps(
      tasks.filter(({ task }) => task.kind === 'mock').map(({ task }) => task),
    );

    const domainIdBySlug = new Map<string, string>();
    let metricCount = 0;
    for (const { metric } of metrics) {
      let domainId = domainIdBySlug.get(metric.domain);
      if (!domainId) {
        const meta = DOMAIN_META[metric.domain] ?? {
          title: titleCase(metric.domain),
          description: '',
          sortOrder: 99,
        };
        const domain = await this.prisma.metricDomain.upsert({
          where: { slug: metric.domain },
          create: {
            slug: metric.domain,
            title: meta.title,
            description: meta.description,
            sortOrder: meta.sortOrder,
          },
          update: {
            title: meta.title,
            description: meta.description,
            sortOrder: meta.sortOrder,
          },
        });
        domainId = domain.id;
        domainIdBySlug.set(metric.domain, domainId);
      }

      const dbMetric = await this.prisma.metric.upsert({
        where: { slug: metric.slug },
        create: {
          slug: metric.slug,
          title: metric.title,
          definition: metric.definition,
          formula: metric.formula,
          interpretation: metric.interpretation,
          pitfalls: metric.pitfalls,
          tags: metric.tags,
          roles: metric.roles,
          relatedSlugs: metric.related,
          parentSlug: metric.parent ?? null,
          childrenSlugs: metric.children,
          interviewQuestions: metric.interview_questions,
          sqlByDialect: metric.sql,
          dataset: metric.dataset,
          domainId,
        },
        update: {
          title: metric.title,
          definition: metric.definition,
          formula: metric.formula,
          interpretation: metric.interpretation,
          pitfalls: metric.pitfalls,
          tags: metric.tags,
          roles: metric.roles,
          relatedSlugs: metric.related,
          parentSlug: metric.parent ?? null,
          childrenSlugs: metric.children,
          interviewQuestions: metric.interview_questions,
          sqlByDialect: metric.sql,
          dataset: metric.dataset,
          domainId,
        },
      });

      await this.prisma.metricTaskLink.deleteMany({
        where: { metricId: dbMetric.id },
      });
      for (const taskSlug of metric.tasks) {
        const task = await this.prisma.task.findUnique({
          where: { slug: taskSlug },
        });
        if (!task) {
          this.logger.warn(
            `Metric ${metric.slug} references unknown task ${taskSlug}`,
          );
          continue;
        }
        await this.prisma.metricTaskLink.create({
          data: { metricId: dbMetric.id, taskId: task.id },
        });
      }
      metricCount += 1;
    }

    return {
      contentRoot: root,
      tracks: tracks.length,
      skills: skillCount,
      tasks: taskCount,
      metrics: metricCount,
      datasets: DATASET_CATALOG.length,
    };
  }

  private async syncDatasets(): Promise<void> {
    for (const dataset of DATASET_CATALOG) {
      const dbDataset = await this.prisma.dataset.upsert({
        where: { slug: dataset.slug },
        create: {
          slug: dataset.slug,
          title: dataset.title,
          description: dataset.description,
          domain: dataset.domain,
        },
        update: {
          title: dataset.title,
          description: dataset.description,
          domain: dataset.domain,
        },
      });

      for (const variant of dataset.variants) {
        await this.prisma.datasetVariant.upsert({
          where: { slug: variant.slug },
          create: {
            slug: variant.slug,
            title: variant.title,
            isHidden: variant.isHidden,
            datasetId: dbDataset.id,
          },
          update: {
            title: variant.title,
            isHidden: variant.isHidden,
            datasetId: dbDataset.id,
          },
        });
      }
    }
  }

  /**
   * Attach query steps (sibling katas `{projectId}-sN`) plus a written
   * conclusion step for each project overview task.
   */
  private async syncProjectSteps(projectIds: string[]): Promise<void> {
    for (const projectSlug of projectIds) {
      const project = await this.prisma.task.findUnique({
        where: { slug: projectSlug },
        select: { id: true, promptMd: true },
      });
      if (!project) {
        continue;
      }

      const stepTasks = await this.prisma.task.findMany({
        where: {
          slug: { startsWith: `${projectSlug}-s` },
          kind: 'kata',
        },
        orderBy: { slug: 'asc' },
        select: {
          slug: true,
          title: true,
          promptMd: true,
          checkMode: true,
          orderSensitive: true,
          floatEpsilon: true,
          matchColumnNames: true,
          hiddenVariants: true,
          solutions: true,
        },
      });

      await this.prisma.projectStep.deleteMany({
        where: { taskId: project.id },
      });

      let sortOrder = 0;
      for (const step of stepTasks) {
        sortOrder += 1;
        const stepSlug = step.slug.slice(`${projectSlug}-`.length);
        const stepKind =
          step.checkMode === 'chart'
            ? 'chart'
            : step.checkMode === 'variable' || step.checkMode === 'function'
              ? 'python'
              : step.checkMode === 'choice'
                ? 'quiz'
                : 'query';
        await this.prisma.projectStep.create({
          data: {
            taskId: project.id,
            slug: stepSlug,
            title: step.title,
            kind: stepKind,
            promptMd: step.promptMd,
            sortOrder,
            checkMode: step.checkMode,
            checkJson: {
              order_sensitive: step.orderSensitive,
              float_epsilon: step.floatEpsilon,
              match_column_names: step.matchColumnNames,
              hidden_variants: step.hiddenVariants,
              solution: step.solutions,
              source_task: step.slug,
            },
          },
        });
      }

      sortOrder += 1;
      await this.prisma.projectStep.create({
        data: {
          taskId: project.id,
          slug: 'written-conclusion',
          title: 'Written conclusion',
          kind: 'written',
          promptMd: project.promptMd,
          sortOrder,
          checkMode: 'rubric',
          checkJson: { mode: 'rubric' },
        },
      });
    }
  }

  /**
   * Attach mock interview steps from `mock.tasks` references.
   */
  private async syncMockSteps(mockTasks: Task[]): Promise<void> {
    for (const mock of mockTasks) {
      const project = await this.prisma.task.findUnique({
        where: { slug: mock.id },
        select: { id: true },
      });
      if (!project || !mock.mock) {
        continue;
      }

      await this.prisma.projectStep.deleteMany({
        where: { taskId: project.id },
      });

      let sortOrder = 0;
      for (const sourceSlug of mock.mock.tasks) {
        const source = await this.prisma.task.findUnique({
          where: { slug: sourceSlug },
          select: {
            slug: true,
            title: true,
            kind: true,
            runtime: true,
            promptMd: true,
            checkMode: true,
            quizJson: true,
            chartJson: true,
          },
        });
        if (!source) {
          this.logger.warn(
            `Mock ${mock.id} references unknown task ${sourceSlug}`,
          );
          continue;
        }

        sortOrder += 1;
        const stepKind =
          source.kind === 'quiz'
            ? ('quiz' as const)
            : source.runtime === 'python'
              ? ('python' as const)
              : source.checkMode === 'chart'
                ? ('chart' as const)
                : ('query' as const);
        await this.prisma.projectStep.create({
          data: {
            taskId: project.id,
            slug: `q${String(sortOrder).padStart(2, '0')}`,
            title: source.title,
            kind: stepKind,
            promptMd: source.promptMd,
            sortOrder,
            checkMode: source.checkMode,
            checkJson: {
              source_task: source.slug,
              quiz: source.quizJson,
              runtime: source.runtime,
              chart: source.chartJson,
            },
          },
        });
      }
    }
  }

  private async upsertTask(
    task: Task,
    skillIdBySlug: Map<string, string>,
    datasetIdBySlug: Map<string, string>,
  ): Promise<void> {
    const skillId = skillIdBySlug.get(task.skill);
    if (!skillId) {
      throw new Error(
        `Task ${task.id} references unknown skill "${task.skill}"`,
      );
    }

    let datasetId: string | null = null;
    if (task.dataset) {
      datasetId = datasetIdBySlug.get(task.dataset) ?? null;
      if (!datasetId) {
        throw new Error(
          `Task ${task.id} references unknown dataset "${task.dataset}"`,
        );
      }
    }

    const quizJson = task.quiz
      ? (JSON.parse(JSON.stringify(task.quiz)) as object)
      : undefined;
    const mockJson = task.mock
      ? (JSON.parse(JSON.stringify(task.mock)) as object)
      : undefined;
    const chartJson = task.chart
      ? (JSON.parse(JSON.stringify(task.chart)) as object)
      : undefined;
    const testsJson = task.tests
      ? (JSON.parse(JSON.stringify(task.tests)) as object)
      : undefined;
    const notebookJson = task.notebook
      ? (JSON.parse(JSON.stringify(task.notebook)) as object)
      : undefined;
    const answerPayload =
      task.answer === undefined
        ? undefined
        : (JSON.parse(JSON.stringify(task.answer)) as object);
    const answersJson =
      answerPayload &&
      typeof answerPayload === 'object' &&
      answerPayload !== null &&
      'default' in answerPayload
        ? answerPayload
        : answerPayload
          ? { default: answerPayload }
          : undefined;

    await this.prisma.task.upsert({
      where: { slug: task.id },
      create: {
        slug: task.id,
        title: task.title,
        kind: task.kind as TaskKind,
        runtime: task.runtime as TaskRuntime,
        difficulty: task.difficulty,
        promptMd: task.prompt,
        hints: task.hints,
        theoryRefs: task.theory_refs,
        tags: task.tags,
        roles: task.roles,
        competencies: task.competencies,
        dialects: task.dialects as PrismaDialect[],
        solutions: task.solution ?? {},
        answerJson: answerPayload,
        answersJson,
        expectedVariable: task.check.expected_variable,
        expectedFunction: task.check.expected_function,
        quizJson,
        mockJson,
        chartJson,
        testsJson,
        notebookJson,
        checkMode: task.check.mode as CheckMode,
        orderSensitive: task.check.order_sensitive,
        floatEpsilon: task.check.float_epsilon,
        matchColumnNames: task.check.match_column_names,
        hiddenVariants: task.check.hidden_variants,
        sandboxMode: task.sandbox?.mode ?? 'readonly',
        seedSql: task.seed ?? null,
        assertSql: task.assert ?? null,
        skillId,
        datasetId,
      },
      update: {
        title: task.title,
        kind: task.kind as TaskKind,
        runtime: task.runtime as TaskRuntime,
        difficulty: task.difficulty,
        promptMd: task.prompt,
        hints: task.hints,
        theoryRefs: task.theory_refs,
        tags: task.tags,
        roles: task.roles,
        competencies: task.competencies,
        dialects: task.dialects as PrismaDialect[],
        solutions: task.solution ?? {},
        answerJson: answerPayload,
        answersJson,
        expectedVariable: task.check.expected_variable ?? null,
        expectedFunction: task.check.expected_function ?? null,
        quizJson,
        mockJson,
        chartJson,
        testsJson,
        notebookJson,
        checkMode: task.check.mode as CheckMode,
        orderSensitive: task.check.order_sensitive,
        floatEpsilon: task.check.float_epsilon,
        matchColumnNames: task.check.match_column_names,
        hiddenVariants: task.check.hidden_variants,
        sandboxMode: task.sandbox?.mode ?? 'readonly',
        seedSql: task.seed ?? null,
        assertSql: task.assert ?? null,
        skillId,
        datasetId,
      },
    });
  }
}

const DOMAIN_META: Record<
  string,
  { title: string; description: string; sortOrder: number }
> = {
  product: {
    title: 'Product analytics',
    description: 'Engagement, retention, and monetization metrics.',
    sortOrder: 1,
  },
  ecommerce: {
    title: 'E-commerce',
    description: 'Orders, revenue, and catalog performance.',
    sortOrder: 2,
  },
  gamedev: {
    title: 'GameDev',
    description: 'Mobile and live-ops retention, ARPDAU, and progression.',
    sortOrder: 3,
  },
  igaming: {
    title: 'iGaming',
    description:
      'FTD, GGR, NGR, hold, bonus efficiency, reactivation, VIP, and player-value metrics.',
    sortOrder: 4,
  },
  saas: {
    title: 'SaaS',
    description: 'Subscriptions, MRR, and account health.',
    sortOrder: 5,
  },
  growth: {
    title: 'Growth',
    description: 'Acquisition funnels and conversion.',
    sortOrder: 6,
  },
  ab_testing: {
    title: 'A/B testing',
    description: 'Experiment sanity checks and readout metrics.',
    sortOrder: 7,
  },
  marketing: {
    title: 'Marketing / Growth',
    description: 'Acquisition, attribution, CAC, and ROAS.',
    sortOrder: 8,
  },
  finance: {
    title: 'Finance',
    description: 'Margins, burn, runway, variance, and unit economics (LTV:CAC, payback).',
    sortOrder: 9,
  },
  data_quality: {
    title: 'Data quality',
    description: 'Freshness, completeness, and duplicate rates.',
    sortOrder: 10,
  },
};

function titleCase(value: string): string {
  return value
    .split(/[-_]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
