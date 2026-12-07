import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { QueryResult } from '@analyst-edu/shared';
import type { Request } from 'express';
import { ExecutionService } from './execution.service.js';

@Controller('execution')
@UseGuards(ThrottlerGuard)
export class ExecutionController {
  constructor(private readonly execution: ExecutionService) {}

  @Post('run')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async run(
    @Body() body: unknown,
    @Req() req: Request,
  ): Promise<QueryResult> {
    const userKey = resolveUserKey(req);
    return this.execution.run(body, { userKey });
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
