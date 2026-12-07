import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type {
  LoginRequest,
  PublicUser,
  RegisterRequest,
} from '@analyst-edu/shared';
import type { Response } from 'express';
import type { AppConfig } from '../config/configuration.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AUTH_COOKIE_NAME } from './auth.constants.js';
import type { AuthUser, JwtPayload } from './auth.types.js';
import { hashPassword, verifyPassword } from './password.js';
import { generateUniqueUsername } from './username.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<AppConfig, true>,
  ) {}

  async register(input: RegisterRequest): Promise<AuthUser> {
    const email = input.email.toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email already registered');
    }

    const displayName = input.displayName?.trim() || email.split('@')[0]!;
    const username = await generateUniqueUsername(
      this.prisma,
      email.split('@')[0] || displayName,
    );

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash: await hashPassword(input.password),
        displayName,
        username,
      },
    });
    return toAuthUser(user);
  }

  async validateLocal(
    email: string,
    password: string,
  ): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    if (!user?.passwordHash) {
      return null;
    }
    const ok = await verifyPassword(password, user.passwordHash);
    return ok ? toAuthUser(user) : null;
  }

  async loginLocal(input: LoginRequest): Promise<AuthUser> {
    const user = await this.validateLocal(input.email, input.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    return user;
  }

  async upsertGithubUser(profile: {
    githubId: string;
    displayName: string;
    email: string | null;
    avatarUrl: string | null;
  }): Promise<AuthUser> {
    const existing = await this.prisma.user.findUnique({
      where: { githubId: profile.githubId },
    });
    if (existing) {
      const updated = await this.prisma.user.update({
        where: { id: existing.id },
        data: {
          displayName: profile.displayName || existing.displayName,
          avatarUrl: profile.avatarUrl ?? existing.avatarUrl,
          email: existing.email ?? profile.email,
        },
      });
      return toAuthUser(updated);
    }

    if (profile.email) {
      const byEmail = await this.prisma.user.findUnique({
        where: { email: profile.email.toLowerCase() },
      });
      if (byEmail) {
        const linked = await this.prisma.user.update({
          where: { id: byEmail.id },
          data: {
            githubId: profile.githubId,
            avatarUrl: profile.avatarUrl ?? byEmail.avatarUrl,
            displayName: profile.displayName || byEmail.displayName,
          },
        });
        return toAuthUser(linked);
      }
    }

    const displayName =
      profile.displayName || `github-${profile.githubId}`;
    const usernameSeed =
      profile.email?.split('@')[0] ||
      profile.displayName ||
      `gh-${profile.githubId}`;
    const username = await generateUniqueUsername(this.prisma, usernameSeed);

    const created = await this.prisma.user.create({
      data: {
        githubId: profile.githubId,
        email: profile.email?.toLowerCase() ?? null,
        displayName,
        username,
        avatarUrl: profile.avatarUrl,
      },
    });
    return toAuthUser(created);
  }

  async findUserById(id: string): Promise<AuthUser | null> {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? toAuthUser(user) : null;
  }

  signToken(user: AuthUser): string {
    const payload: JwtPayload = { sub: user.id, email: user.email };
    return this.jwt.sign(payload);
  }

  setAuthCookie(res: Response, token: string): void {
    const auth = this.config.get('auth', { infer: true });
    res.cookie(AUTH_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: auth.cookieSecure,
      maxAge: auth.cookieMaxAgeMs,
      path: '/',
    });
  }

  clearAuthCookie(res: Response): void {
    const auth = this.config.get('auth', { infer: true });
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: auth.cookieSecure,
      path: '/',
    });
  }

  toPublicUser(user: AuthUser): PublicUser {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      displayName: user.displayName,
      avatarUrl: user.avatarUrl,
      xp: user.xp,
      rank: user.rank,
      streakDays: user.streakDays,
    };
  }
}

function toAuthUser(user: {
  id: string;
  email: string | null;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  xp: number;
  rank: string;
  streakDays: number;
}): AuthUser {
  return {
    id: user.id,
    email: user.email,
    username: user.username,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    xp: user.xp,
    rank: user.rank,
    streakDays: user.streakDays,
  };
}
