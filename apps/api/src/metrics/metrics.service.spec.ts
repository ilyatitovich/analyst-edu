import { describe, expect, it, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { MetricsService } from './metrics.service.js';

describe('MetricsService', () => {
  it('lists metrics with domain and search filters', async () => {
    const findMany = vi.fn().mockResolvedValue([
      {
        slug: 'dau',
        title: 'Daily Active Users',
        definition: 'Distinct users per day',
        formula: 'COUNT(DISTINCT user_id)',
        tags: ['engagement'],
        dataset: 'ecommerce',
        sqlByDialect: { postgres: 'SELECT 1', clickhouse: 'SELECT 1' },
        domain: { slug: 'product', title: 'Product analytics' },
      },
    ]);
    const prisma = {
      metric: { findMany },
      metricDomain: { findMany: vi.fn() },
    };
    const service = new MetricsService(prisma as never);

    const rows = await service.listMetrics({ domain: 'product', q: 'dau' });

    expect(findMany).toHaveBeenCalledOnce();
    expect(rows).toEqual([
      {
        slug: 'dau',
        title: 'Daily Active Users',
        definition: 'Distinct users per day',
        formula: 'COUNT(DISTINCT user_id)',
        tags: ['engagement'],
        dataset: 'ecommerce',
        domain: { slug: 'product', title: 'Product analytics' },
        dialects: ['postgres', 'clickhouse'],
      },
    ]);
  });

  it('throws when metric slug is missing', async () => {
    const prisma = {
      metric: { findUnique: vi.fn().mockResolvedValue(null) },
      metricDomain: { findMany: vi.fn() },
    };
    const service = new MetricsService(prisma as never);

    await expect(service.getMetric('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
