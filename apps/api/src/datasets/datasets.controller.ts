import { Controller, Get, Param, Query, Req } from '@nestjs/common';
import type { QueryResult } from '@analyst-edu/shared';
import type { Request } from 'express';
import { DatasetsService } from './datasets.service.js';

@Controller('datasets')
export class DatasetsController {
  constructor(private readonly datasets: DatasetsService) {}

  @Get()
  list() {
    return this.datasets.list();
  }

  @Get('schemas')
  listSchemas() {
    return this.datasets.listSchemas();
  }

  @Get(':slug/schema')
  getSchema(@Param('slug') slug: string) {
    return this.datasets.getSchema(slug);
  }

  @Get(':slug/tables/:table/sample')
  sample(
    @Param('slug') slug: string,
    @Param('table') table: string,
    @Query('dialect') dialect = 'postgres',
    @Req() req: Request,
  ): Promise<QueryResult> {
    return this.datasets.sampleRows(slug, table, dialect, resolveUserKey(req));
  }

  @Get(':slug/tables/:table/export.csv')
  async exportCsv(
    @Param('slug') slug: string,
    @Param('table') table: string,
    @Req() req: Request,
  ) {
    return this.datasets.exportCsv(slug, table, resolveUserKey(req));
  }
}

function resolveUserKey(req: Request): string {
  const header = req.header('x-user-id');
  if (header && header.trim().length > 0) {
    return `user:${header.trim()}`;
  }
  const forwarded = req.header('x-forwarded-for');
  if (forwarded) {
    return `ip:${forwarded.split(',')[0]!.trim()}`;
  }
  return `ip:${req.ip ?? 'anonymous'}`;
}
