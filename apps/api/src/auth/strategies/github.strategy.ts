import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type Profile } from 'passport-github2';
import type { AppConfig } from '../../config/configuration.js';
import { GITHUB_STRATEGY } from '../auth.constants.js';
import { AuthService } from '../auth.service.js';
import type { AuthUser } from '../auth.types.js';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, GITHUB_STRATEGY) {
  constructor(
    config: ConfigService<AppConfig, true>,
    private readonly auth: AuthService,
  ) {
    const github = config.get('auth.github', { infer: true });
    super({
      clientID: github.clientId || 'disabled',
      clientSecret: github.clientSecret || 'disabled',
      callbackURL: github.callbackUrl,
      scope: ['user:email'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<AuthUser> {
    const email = profile.emails?.[0]?.value ?? null;

    return this.auth.upsertGithubUser({
      githubId: profile.id,
      displayName: profile.displayName || profile.username || profile.id,
      email,
      avatarUrl: profile.photos?.[0]?.value ?? null,
    });
  }
}
