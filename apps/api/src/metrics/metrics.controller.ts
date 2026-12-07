import { Controller, Get, Param, Query } from '@nestjs/common';
import { MetricsService } from './metrics.service.js';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metrics: MetricsService) {}

  @Get('domains')
  listDomains() {
    return this.metrics.listDomains();
  }

  @Get()
  listMetrics(
    @Query('domain') domain?: string,
    @Query('q') q?: string,
    @Query('tag') tag?: string,
  ) {
    return this.metrics.listMetrics({ domain, q, tag });
  }

  @Get(':slug')
  getMetric(@Param('slug') slug: string) {
    return this.metrics.getMetric(slug);
  }
}
