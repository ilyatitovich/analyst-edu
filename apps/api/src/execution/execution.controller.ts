import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { QueryResult } from '@analyst-edu/shared';
import type { Request } from 'express';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import type { AuthUser } from '../auth/auth.types.js';
import { ExecutionService } from './execution.service.js';

type AuthedRequest = Request & { user?: AuthUser };

@Controller('execution')
@UseGuards(ThrottlerGuard, OptionalJwtAuthGuard)
export class ExecutionController {
  constructor(private readonly execution: ExecutionService) {}

  @Post('run')
  @Throttle({ default: { limit: 60, ttl: 60_000 } })
  async run(
    @Body() body: unknown,
    @Req() req: AuthedRequest,
  ): Promise<QueryResult> {
    const user = req.user ?? null;
    const userKey = user ? `user:${user.id}` : `ip:${req.ip ?? 'anonymous'}`;
    return this.execution.run(body, { userKey, user });
  }
}
