import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';
import { PrismaService } from './prisma/prisma.service.js';

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('health')
  async health(): Promise<{
    status: 'ok' | 'degraded';
    checks: Record<string, 'up' | 'down'>;
  }> {
    const checks: Record<string, 'up' | 'down'> = {
      api: 'up',
      database: 'down',
    };
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      checks.database = 'up';
    } catch {
      checks.database = 'down';
    }
    const status = checks.database === 'up' ? 'ok' : 'degraded';
    return { status, checks };
  }
}
