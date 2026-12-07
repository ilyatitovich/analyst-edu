import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type { MockAttempt } from '@analyst-edu/shared';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { MocksService } from './mocks.service.js';

@Controller('mocks')
@UseGuards(JwtAuthGuard)
export class MocksController {
  constructor(private readonly mocks: MocksService) {}

  @Post(':taskId/start')
  start(
    @CurrentUser() user: AuthUser,
    @Param('taskId') taskId: string,
  ): Promise<MockAttempt> {
    return this.mocks.start(user, taskId);
  }

  @Get('attempts/:id')
  getAttempt(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<MockAttempt> {
    return this.mocks.getAttempt(user, id);
  }

  @Post('attempts/:id/finish')
  finish(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<MockAttempt> {
    return this.mocks.finish(user, id);
  }
}
