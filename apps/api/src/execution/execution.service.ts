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
import type { SandboxRole } from './adapters/dialect-adapter.js';
import { EXECUTION_QUEUE } from './constants.js';
import { DatasetAccessService } from './dataset-access.service.js';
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
    private readonly datasetAccess: DatasetAccessService,
    config: ConfigService<AppConfig, true>,
  ) {
    this.limits = {
      maxRows: config.get('execution.maxRows', { infer: true }),
      statementTimeoutMs: config.get('execution.statementTimeoutMs', {
        infer: true,
      }),
      maxResultBytes: config.get('execution.maxResultBytes', { infer: true }),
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

    const role =
      options.role ??
      (await this.datasetAccess.resolveLearnerAccess(request.dataset, options.user))
        .role;

    await this.rateLimiter.acquire(options.userKey);
    try {
      if (options.sync) {
        return this.runSync(request, role);
      }
      return await this.enqueueAndWait(request, options.userKey, role);
    } finally {
      await this.rateLimiter.release(options.userKey);
    }
  }

  /**
   * Direct adapter execution for trusted internal callers (tests, checker).
   * Accepts hidden `*_v2` datasets that learners cannot request over HTTP.
   */
  async runSync(
    request: {
      dialect: RunQueryRequest['dialect'];
      dataset: string;
      sql: string;
    },
    role: SandboxRole = 'learner',
    limitsOverride?: Partial<typeof this.limits>,
  ): Promise<QueryResult> {
    const adapter = this.adapters.get(request.dialect);
    const limits = { ...this.limits, ...limitsOverride };
    return adapter.run(request.sql, request.dataset, limits, role);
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
    role: SandboxRole,
  ): Promise<QueryResult> {
    const job = await this.queue.add(
      'run',
      {
        request,
        userKey,
        limits: this.limits,
        role,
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
