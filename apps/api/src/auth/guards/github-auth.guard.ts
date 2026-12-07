import {
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import type { AppConfig } from '../../config/configuration.js';
import { GITHUB_STRATEGY } from '../auth.constants.js';

@Injectable()
export class GithubAuthGuard extends AuthGuard(GITHUB_STRATEGY) {
  constructor(private readonly config: ConfigService<AppConfig, true>) {
    super();
  }

  override canActivate(context: ExecutionContext) {
    const github = this.config.get('auth.github', { infer: true });
    if (!github.clientId || !github.clientSecret) {
      throw new ServiceUnavailableException(
        'GitHub OAuth is not configured (set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET)',
      );
    }
    return super.canActivate(context);
  }
}
