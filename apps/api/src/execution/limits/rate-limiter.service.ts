import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Redis } from 'ioredis';
import type { AppConfig } from '../../config/configuration.js';
import { REDIS_CLIENT } from '../constants.js';

@Injectable()
export class RateLimiterService implements OnModuleDestroy {
  private readonly rateLimitPerMinute: number;
  private readonly userConcurrency: number;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    config: ConfigService<AppConfig, true>,
  ) {
    const execution = config.get('execution', { infer: true });
    this.rateLimitPerMinute = execution.rateLimitPerMinute;
    this.userConcurrency = execution.userConcurrency;
  }

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
  }

  /** Fixed-window rate limit + in-flight concurrency cap per user key. */
  async acquire(userKey: string): Promise<void> {
    const rateKey = `exec:rate:${userKey}`;
    const inflightKey = `exec:inflight:${userKey}`;

    const rateCount = await this.redis.incr(rateKey);
    if (rateCount === 1) {
      await this.redis.expire(rateKey, 60);
    }
    if (rateCount > this.rateLimitPerMinute) {
      throw new HttpException(
        `Rate limit exceeded: max ${this.rateLimitPerMinute} queries per minute`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const inflight = await this.redis.incr(inflightKey);
    await this.redis.expire(inflightKey, 120);
    if (inflight > this.userConcurrency) {
      await this.redis.decr(inflightKey);
      throw new HttpException(
        `Too many concurrent queries: max ${this.userConcurrency} in flight`,
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  async release(userKey: string): Promise<void> {
    const inflightKey = `exec:inflight:${userKey}`;
    const remaining = await this.redis.decr(inflightKey);
    if (remaining <= 0) {
      await this.redis.del(inflightKey);
    }
  }
}
