import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import type {
  CommunitySolution,
  SubmitTaskResponse,
  UserProgress,
} from '@analyst-edu/shared';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { ProgressService } from './progress.service.js';

@Controller('progress')
@UseGuards(JwtAuthGuard)
export class ProgressController {
  constructor(private readonly progress: ProgressService) {}

  @Get('me')
  me(@CurrentUser() user: AuthUser): Promise<UserProgress> {
    return this.progress.getMyProgress(user);
  }

  @Post('submissions')
  submit(
    @CurrentUser() user: AuthUser,
    @Body() body: unknown,
  ): Promise<SubmitTaskResponse> {
    return this.progress.submit(user, body);
  }

  @Get('tasks/:id/solutions')
  communitySolutions(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
  ): Promise<CommunitySolution[]> {
    return this.progress.listCommunitySolutions(user, id);
  }
}
