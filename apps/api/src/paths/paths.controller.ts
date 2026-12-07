import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PathsService } from './paths.service.js';

@Controller('paths')
export class PathsController {
  constructor(private readonly paths: PathsService) {}

  @Get()
  list() {
    return this.paths.list();
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  get(@Param('slug') slug: string, @Req() req: { user?: AuthUser }) {
    return this.paths.get(slug, req.user ?? null);
  }

  @Get(':slug/readiness')
  @UseGuards(JwtAuthGuard)
  readiness(@Param('slug') slug: string, @CurrentUser() user: AuthUser) {
    return this.paths.readiness(slug, user);
  }
}
