import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface TrackSummary {
  slug: string;
  title: string;
  description: string;
  unlocked: boolean;
  skillCount: number;
  sortOrder: number;
}

export interface SkillNode {
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  masteryKataCount: number;
  hardDifficultyMin: number;
  prerequisites: string[];
  taskCount: number;
}

export interface SkillDetail extends SkillNode {
  theoryMd: string;
  trackSlug: string;
  tasks: TaskSummary[];
}

export interface TaskSummary {
  id: string;
  title: string;
  kind: string;
  difficulty: number;
  dataset: string | null;
  dialects: string[];
  tags: string[];
}

export interface PublicTaskDetail {
  id: string;
  title: string;
  kind: string;
  runtime: string;
  difficulty: number;
  dataset: string | null;
  dialects: string[];
  sandboxMode: 'readonly' | 'writable';
  prompt: string;
  hints: string[];
  theoryRefs: string[];
  tags: string[];
  skillSlug: string;
  trackSlug: string;
  starterCode?: string;
  quiz?: {
    type: 'single' | 'multiple';
    options: { id: string; text: string }[];
  };
  mock?: {
    duration_min: number;
    tasks: string[];
  };
  chart?: Record<string, unknown>;
  tests?: {
    cases: { id: string; input: unknown }[];
  };
  roles?: string[];
  competencies?: string[];
  check: {
    mode: string;
    order_sensitive: boolean;
    float_epsilon: number;
    match_column_names: boolean;
    hidden_variants: string[];
    expected_variable?: string;
    expected_function?: string;
  };
}

@Injectable()
export class CurriculumService {
  constructor(private readonly prisma: PrismaService) {}

  async listTracks(): Promise<TrackSummary[]> {
    const tracks = await this.prisma.track.findMany({
      where: { slug: { not: 'career-roles' } },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { skills: true } } },
    });
    return tracks.map((track) => ({
      slug: track.slug,
      title: track.title,
      description: track.description,
      unlocked: track.unlocked,
      skillCount: track._count.skills,
      sortOrder: track.sortOrder,
    }));
  }

  async getTrack(slug: string) {
    const track = await this.prisma.track.findUnique({
      where: { slug },
      include: {
        skills: {
          orderBy: { sortOrder: 'asc' },
          include: {
            prerequisitesOf: {
              include: { prerequisite: { select: { slug: true } } },
            },
            _count: { select: { tasks: true } },
          },
        },
      },
    });
    if (!track) {
      throw new NotFoundException(`Track ${slug} not found`);
    }

    return {
      slug: track.slug,
      title: track.title,
      description: track.description,
      unlocked: track.unlocked,
      skills: track.skills.map(
        (skill): SkillNode => ({
          slug: skill.slug,
          title: skill.title,
          description: skill.description,
          sortOrder: skill.sortOrder,
          masteryKataCount: skill.masteryKataCount,
          hardDifficultyMin: skill.hardDifficultyMin,
          prerequisites: skill.prerequisitesOf.map((p) => p.prerequisite.slug),
          taskCount: skill._count.tasks,
        }),
      ),
    };
  }

  async getSkill(slug: string): Promise<SkillDetail> {
    const skill = await this.prisma.skill.findUnique({
      where: { slug },
      include: {
        track: { select: { slug: true } },
        prerequisitesOf: {
          include: { prerequisite: { select: { slug: true } } },
        },
        tasks: {
          orderBy: [{ difficulty: 'asc' }, { slug: 'asc' }],
          include: { dataset: { select: { slug: true } } },
        },
      },
    });
    if (!skill) {
      throw new NotFoundException(`Skill ${slug} not found`);
    }

    return {
      slug: skill.slug,
      title: skill.title,
      description: skill.description,
      theoryMd: skill.theoryMd,
      sortOrder: skill.sortOrder,
      masteryKataCount: skill.masteryKataCount,
      hardDifficultyMin: skill.hardDifficultyMin,
      prerequisites: skill.prerequisitesOf.map((p) => p.prerequisite.slug),
      taskCount: skill.tasks.length,
      trackSlug: skill.track.slug,
      tasks: skill.tasks.map((task) => ({
        id: task.slug,
        title: task.title,
        kind: task.kind,
        difficulty: task.difficulty,
        dataset: task.dataset?.slug ?? null,
        dialects: task.dialects,
        tags: task.tags,
      })),
    };
  }

  async listTasks(trackSlug?: string): Promise<
    { id: string; title: string; skillSlug: string; difficulty: number }[]
  > {
    const tasks = await this.prisma.task.findMany({
      where: trackSlug
        ? { skill: { track: { slug: trackSlug } } }
        : undefined,
      orderBy: [{ skill: { sortOrder: 'asc' } }, { difficulty: 'asc' }, { slug: 'asc' }],
      select: {
        slug: true,
        title: true,
        difficulty: true,
        skill: { select: { slug: true } },
      },
    });
    return tasks.map((task) => ({
      id: task.slug,
      title: task.title,
      skillSlug: task.skill.slug,
      difficulty: task.difficulty,
    }));
  }

  async getTask(taskId: string): Promise<PublicTaskDetail> {
    const task = await this.prisma.task.findUnique({
      where: { slug: taskId },
      include: {
        dataset: { select: { slug: true } },
        skill: {
          include: { track: { select: { slug: true } } },
        },
      },
    });
    if (!task) {
      throw new NotFoundException(`Task ${taskId} not found`);
    }

    const quizJson = task.quizJson as
      | {
          type?: 'single' | 'multiple';
          options?: { id: string; text: string }[];
        }
      | null;
    const mockJson = task.mockJson as
      | { duration_min?: number; tasks?: string[] }
      | null;

    const solutions = task.solutions as Record<string, string>;
    const starterCode =
      task.runtime === 'python'
        ? solutions.python
        : task.runtime === 'excel'
          ? solutions.excel
          : undefined;

    return {
      id: task.slug,
      title: task.title,
      kind: task.kind,
      runtime: task.runtime,
      difficulty: task.difficulty,
      dataset: task.dataset?.slug ?? null,
      dialects: task.dialects,
      sandboxMode:
        task.sandboxMode === 'writable' ? 'writable' : 'readonly',
      prompt: task.promptMd,
      hints: task.hints,
      theoryRefs: task.theoryRefs,
      tags: task.tags,
      skillSlug: task.skill.slug,
      trackSlug: task.skill.track.slug,
      // Starter / reference templates for non-SQL runtimes (solutions stay hidden for SQL).
      starterCode:
        task.runtime === 'sql'
          ? undefined
          : stripSolutionToStarter(starterCode),
      quiz:
        quizJson?.type && quizJson.options
          ? {
              type: quizJson.type,
              // Shuffle so letter-position / id-order cannot leak the answer.
              options: shuffleOptions(quizJson.options),
            }
          : undefined,
      mock:
        mockJson?.duration_min && mockJson.tasks
          ? {
              duration_min: mockJson.duration_min,
              tasks: mockJson.tasks,
            }
          : undefined,
      chart: publicChartSpec(task.chartJson),
      tests: publicTests(task.testsJson),
      roles: task.roles,
      competencies: task.competencies,
      check: {
        mode: task.checkMode,
        order_sensitive: task.orderSensitive,
        float_epsilon: task.floatEpsilon,
        match_column_names: task.matchColumnNames,
        // Do not advertise hidden variant slugs to clients.
        hidden_variants: [],
        expected_variable: task.expectedVariable ?? undefined,
        expected_function: task.expectedFunction ?? undefined,
      },
    };
  }
}

function shuffleOptions<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/** Public chart shape: mark/title only — never the graded data/spec. */
function publicChartSpec(raw: unknown): Record<string, unknown> | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const chart = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  if (typeof chart.mark === 'string' || typeof chart.mark === 'object') {
    out.mark = chart.mark;
  }
  if (chart.title !== undefined) out.title = chart.title;
  if (chart.description !== undefined) out.description = chart.description;
  return Object.keys(out).length > 0 ? out : { mark: 'point' };
}

function publicTests(raw: unknown):
  | { cases: { id: string; input: unknown }[] }
  | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const cases = (raw as { cases?: unknown }).cases;
  if (!Array.isArray(cases)) return undefined;
  return {
    cases: cases.map((c) => {
      const row = c as { id: string; input: unknown };
      return { id: row.id, input: row.input };
    }),
  };
}

/** Prefer an explicit `# starter` section; otherwise omit the solution body. */
function stripSolutionToStarter(code: string | undefined): string | undefined {
  if (!code) {
    return undefined;
  }
  const marker = /^#\s*starter\b/im;
  if (!marker.test(code)) {
    // Provide a minimal scaffold, not the full reference solution.
    if (code.includes('import pandas')) {
      return [
        'import pandas as pd',
        '',
        "# Load tables from /data/<table>.csv (already provided).",
        '# Assign your answer to the expected variable, e.g. result = ...',
        '',
      ].join('\n');
    }
    return '';
  }
  const parts = code.split(/^#\s*solution\b/im);
  return parts[0]?.trim() ?? '';
}
