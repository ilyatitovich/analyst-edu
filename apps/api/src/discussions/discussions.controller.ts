import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { DiscussionsService } from './discussions.service.js';

@Controller('discussions')
export class DiscussionsController {
  constructor(private readonly discussions: DiscussionsService) {}

  @Get('tasks/:taskId')
  list(@Param('taskId') taskId: string) {
    return this.discussions.listForTask(taskId);
  }

  @Post('tasks/:taskId')
  @UseGuards(JwtAuthGuard)
  create(
    @CurrentUser() user: AuthUser,
    @Param('taskId') taskId: string,
    @Body() body: { body?: string },
  ) {
    return this.discussions.create(user, taskId, body.body ?? '');
  }
}
