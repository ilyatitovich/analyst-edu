import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import type {
  PortfolioArtifact,
  PublishPortfolioRequest,
} from '@analyst-edu/shared';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PathsService } from '../paths/paths.service.js';

@Controller('portfolio')
export class PortfolioController {
  constructor(private readonly paths: PathsService) {}

  @Post('publish')
  @UseGuards(JwtAuthGuard)
  publish(
    @CurrentUser() user: AuthUser,
    @Body() body: PublishPortfolioRequest,
  ): Promise<PortfolioArtifact> {
    return this.paths.publishArtifact(user, body);
  }
}
