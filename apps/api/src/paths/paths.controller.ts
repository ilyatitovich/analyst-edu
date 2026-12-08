import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import type {
  CareerPathDetail,
  DomainSpecializationSummary,
  JourneySummary,
  PathBlockDetail,
} from '@analyst-edu/shared';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { PathsService } from './paths.service.js';

@Controller()
export class PathsController {
  constructor(private readonly paths: PathsService) {}

  @Get('paths')
  list() {
    return this.paths.list();
  }

  @Get('domains')
  listDomains(
    @Query('role') role?: string,
  ): Promise<DomainSpecializationSummary[]> {
    return this.paths.listDomains(role);
  }

  @Get('me/journeys')
  @UseGuards(JwtAuthGuard)
  listJourneys(@CurrentUser() user: AuthUser): Promise<JourneySummary[]> {
    return this.paths.listJourneys(user);
  }

  @Post('paths/:slug/enroll')
  @UseGuards(JwtAuthGuard)
  enroll(
    @Param('slug') slug: string,
    @CurrentUser() user: AuthUser,
    @Body() body: unknown,
  ): Promise<CareerPathDetail> {
    return this.paths.enroll(slug, user, body);
  }

  @Patch('paths/:slug/enrollment')
  @UseGuards(JwtAuthGuard)
  updateEnrollment(
    @Param('slug') slug: string,
    @CurrentUser() user: AuthUser,
    @Body() body: unknown,
  ): Promise<CareerPathDetail> {
    return this.paths.updateEnrollment(slug, user, body);
  }

  @Post('paths/:slug/pause')
  @UseGuards(JwtAuthGuard)
  pause(
    @Param('slug') slug: string,
    @CurrentUser() user: AuthUser,
  ): Promise<CareerPathDetail> {
    return this.paths.pause(slug, user);
  }

  @Get('paths/:slug/readiness')
  @UseGuards(JwtAuthGuard)
  readiness(@Param('slug') slug: string, @CurrentUser() user: AuthUser) {
    return this.paths.readiness(slug, user);
  }

  @Get('paths/:slug/blocks/:blockSlug')
  @UseGuards(OptionalJwtAuthGuard)
  getBlock(
    @Param('slug') slug: string,
    @Param('blockSlug') blockSlug: string,
    @Req() req: { user?: AuthUser },
  ): Promise<PathBlockDetail> {
    return this.paths.getBlock(slug, blockSlug, req.user ?? null);
  }

  @Get('paths/:slug')
  @UseGuards(OptionalJwtAuthGuard)
  get(@Param('slug') slug: string, @Req() req: { user?: AuthUser }) {
    return this.paths.get(slug, req.user ?? null);
  }
}
