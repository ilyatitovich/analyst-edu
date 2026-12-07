import { Injectable, NotFoundException } from '@nestjs/common';
import type {
  Dialect,
  MetricDetail,
  MetricDomainSummary,
  MetricSummary,
} from '@analyst-edu/shared';
import { DialectSchema } from '@analyst-edu/shared';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class MetricsService {
  constructor(private readonly prisma: PrismaService) {}

  async listDomains(): Promise<MetricDomainSummary[]> {
    const domains = await this.prisma.metricDomain.findMany({
      orderBy: [{ sortOrder: 'asc' }, { title: 'asc' }],
      include: { _count: { select: { metrics: true } } },
    });
    return domains.map((domain) => ({
      slug: domain.slug,
      title: domain.title,
      description: domain.description,
      sortOrder: domain.sortOrder,
      metricCount: domain._count.metrics,
    }));
  }

  async listMetrics(filters: {
    domain?: string;
    q?: string;
    tag?: string;
  }): Promise<MetricSummary[]> {
    const domain = filters.domain?.trim();
    const q = filters.q?.trim();
    const tag = filters.tag?.trim();

    const metrics = await this.prisma.metric.findMany({
      where: {
        ...(domain ? { domain: { slug: domain } } : {}),
        ...(tag ? { tags: { has: tag } } : {}),
        ...(q
          ? {
              OR: [
                { title: { contains: q, mode: 'insensitive' } },
                { definition: { contains: q, mode: 'insensitive' } },
                { slug: { contains: q, mode: 'insensitive' } },
                { tags: { has: q.toLowerCase() } },
              ],
            }
          : {}),
      },
      orderBy: [{ title: 'asc' }],
      include: {
        domain: { select: { slug: true, title: true } },
      },
    });

    return metrics.map((metric) => this.toSummary(metric));
  }

  async getMetric(slug: string): Promise<MetricDetail> {
    const metric = await this.prisma.metric.findUnique({
      where: { slug },
      include: {
        domain: { select: { slug: true, title: true } },
        taskLinks: {
          include: {
            task: {
              select: {
                slug: true,
                title: true,
                difficulty: true,
                skill: { select: { slug: true } },
              },
            },
          },
        },
      },
    });
    if (!metric) {
      throw new NotFoundException(`Metric ${slug} not found`);
    }

    const relatedRows =
      metric.relatedSlugs.length > 0
        ? await this.prisma.metric.findMany({
            where: { slug: { in: metric.relatedSlugs } },
            select: {
              slug: true,
              title: true,
              domain: { select: { slug: true } },
            },
          })
        : [];
    const relatedBySlug = new Map(relatedRows.map((row) => [row.slug, row]));

    const summary = this.toSummary(metric);
    return {
      ...summary,
      interpretation: metric.interpretation,
      pitfalls: metric.pitfalls,
      relatedSlugs: metric.relatedSlugs,
      related: metric.relatedSlugs
        .map((relatedSlug) => relatedBySlug.get(relatedSlug))
        .filter((row): row is NonNullable<typeof row> => Boolean(row))
        .map((row) => ({
          slug: row.slug,
          title: row.title,
          domainSlug: row.domain.slug,
        })),
      parentSlug: metric.parentSlug,
      childrenSlugs: metric.childrenSlugs,
      interviewQuestions: metric.interviewQuestions,
      sqlByDialect: asSqlMap(metric.sqlByDialect),
      tasks: metric.taskLinks.map((link) => ({
        id: link.task.slug,
        title: link.task.title,
        difficulty: link.task.difficulty,
        skillSlug: link.task.skill.slug,
      })),
    };
  }

  private toSummary(metric: {
    slug: string;
    title: string;
    definition: string;
    formula: string;
    tags: string[];
    roles: string[];
    dataset: string;
    sqlByDialect: unknown;
    domain: { slug: string; title: string };
  }): MetricSummary {
    return {
      slug: metric.slug,
      title: metric.title,
      definition: metric.definition,
      formula: metric.formula,
      tags: metric.tags,
      roles: metric.roles,
      dataset: metric.dataset,
      domain: metric.domain,
      dialects: dialectsFromSql(metric.sqlByDialect),
    };
  }
}

function asSqlMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  const out: Record<string, string> = {};
  for (const [key, sql] of Object.entries(value as Record<string, unknown>)) {
    if (typeof sql === 'string' && sql.trim().length > 0) {
      out[key] = sql;
    }
  }
  return out;
}

function dialectsFromSql(value: unknown): Dialect[] {
  return Object.keys(asSqlMap(value))
    .map((key) => DialectSchema.safeParse(key))
    .filter((result) => result.success)
    .map((result) => result.data);
}
