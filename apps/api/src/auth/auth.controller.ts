import {
  Body,
  Controller,
  Get,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  LoginRequestSchema,
  RegisterRequestSchema,
  type PublicUser,
} from '@analyst-edu/shared';
import type { Request, Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import type { AppConfig } from '../config/configuration.js';
import { AuthService } from './auth.service.js';
import { CurrentUser } from './current-user.decorator.js';
import type { AuthUser } from './auth.types.js';
import { GithubAuthGuard } from './guards/github-auth.guard.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { LocalAuthGuard } from './guards/local-auth.guard.js';

@Controller('auth')
@UseGuards(ThrottlerGuard)
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  async register(
    @Body() body: unknown,
    @Res({ passthrough: true }) res: Response,
  ): Promise<PublicUser> {
    const input = RegisterRequestSchema.parse(body);
    const user = await this.auth.register(input);
    this.auth.setAuthCookie(res, this.auth.signToken(user));
    return this.auth.toPublicUser(user);
  }

  @UseGuards(LocalAuthGuard)
  @Post('login')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  async login(
    @Body() body: unknown,
    @CurrentUser() user: AuthUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<PublicUser> {
    LoginRequestSchema.parse(body);
    this.auth.setAuthCookie(res, this.auth.signToken(user));
    return this.auth.toPublicUser(user);
  }

  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response): { ok: true } {
    this.auth.clearAuthCookie(res);
    return { ok: true };
  }

  @UseGuards(JwtAuthGuard)
  @Get('me')
  me(@CurrentUser() user: AuthUser): PublicUser {
    return this.auth.toPublicUser(user);
  }

  @UseGuards(GithubAuthGuard)
  @Get('github')
  githubLogin(): void {
    // Passport redirects to GitHub.
  }

  @UseGuards(GithubAuthGuard)
  @Get('github/callback')
  githubCallback(
    @Req() req: Request & { user: AuthUser },
    @Res() res: Response,
  ): void {
    this.auth.setAuthCookie(res, this.auth.signToken(req.user));
    const webOrigin = this.config.get('webOrigin', { infer: true });
    res.redirect(`${webOrigin}/`);
  }
}
