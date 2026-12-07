import {
  BadRequestException,
  Injectable,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';
import {
  RunQueryRequestSchema,
  type QueryResult,
  type RunQueryRequest,
} from '@analyst-edu/shared';
import { Queue, QueueEvents } from 'bullmq';
import { ZodError } from 'zod';
import type { AppConfig } from '../config/configuration.js';
import { AdapterRegistry } from './adapters/adapter.registry.js';
import { EXECUTION_QUEUE } from './constants.js';
import type { ExecutionJobData, ExecutionRunOptions } from './execution.types.js';
import { RateLimiterService } from './limits/rate-limiter.service.js';
import { assertSafeSingleStatement } from './sql-guard.js';

@Injectable()
export class ExecutionService implements OnModuleInit, OnModuleDestroy {
  private queueEvents!: QueueEvents;
  private readonly limits;
  private readonly jobTimeoutMs: number;
  private readonly redisConnection;

  constructor(
    @InjectQueue(EXECUTION_QUEUE) private readonly queue: Queue<ExecutionJobData>,
    private readonly adapters: AdapterRegistry,
    private readonly rateLimiter: RateLimiterService,
    config: ConfigService<AppConfig, true>,
  ) {
    this.limits = {
      maxRows: config.get('execution.maxRows', { infer: true }),
      statementTimeoutMs: config.get('execution.statementTimeoutMs', {
        infer: true,
      }),
    };
    this.jobTimeoutMs = config.get('execution.jobTimeoutMs', { infer: true });
    const redis = config.get('redis', { infer: true });
    this.redisConnection = { host: redis.host, port: redis.port };
  }

  async onModuleInit(): Promise<void> {
    this.queueEvents = new QueueEvents(EXECUTION_QUEUE, {
      connection: this.redisConnection,
    });
    await this.queueEvents.waitUntilReady();
  }

  async onModuleDestroy(): Promise<void> {
    await this.queueEvents?.close();
  }

  /** Public entry used by HTTP and (later) CheckerModule. */
  async run(
    rawRequest: unknown,
    options: ExecutionRunOptions,
  ): Promise<QueryResult> {
    const request = this.parseRequest(rawRequest);
    request.sql = assertSafeSingleStatement(request.sql);

    await this.rateLimiter.acquire(options.userKey);
    try {
      if (options.sync) {
        return this.runSync(request);
      }
      return await this.enqueueAndWait(request, options.userKey);
    } finally {
      await this.rateLimiter.release(options.userKey);
    }
  }

  /** Direct adapter execution for trusted internal callers (tests, checker). */
  async runSync(request: RunQueryRequest): Promise<QueryResult> {
    const adapter = this.adapters.get(request.dialect);
    return adapter.run(request.sql, request.dataset, this.limits);
  }

  private parseRequest(rawRequest: unknown): RunQueryRequest {
    try {
      return RunQueryRequestSchema.parse(rawRequest);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new BadRequestException({
          message: 'Invalid execution request',
          issues: error.issues,
        });
      }
      throw error;
    }
  }

  private async enqueueAndWait(
    request: RunQueryRequest,
    userKey: string,
  ): Promise<QueryResult> {
    const job = await this.queue.add(
      'run',
      {
        request,
        userKey,
        limits: this.limits,
      },
      {
        removeOnComplete: 100,
        removeOnFail: 50,
        attempts: 1,
      },
    );

    try {
      const result = await job.waitUntilFinished(
        this.queueEvents,
        this.jobTimeoutMs,
      );
      return result as QueryResult;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Query execution failed';
      throw new BadRequestException(message);
    }
  }
}
