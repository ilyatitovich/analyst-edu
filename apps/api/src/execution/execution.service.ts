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
import { PrismaService } from '../prisma/prisma.service.js';
import { AdapterRegistry } from './adapters/adapter.registry.js';
import { PostgresAdapter } from './adapters/postgres.adapter.js';
import type { SandboxRole } from './adapters/dialect-adapter.js';
import { EXECUTION_QUEUE } from './constants.js';
import { DatasetAccessService } from './dataset-access.service.js';
import type { ExecutionJobData, ExecutionRunOptions } from './execution.types.js';
import { RateLimiterService } from './limits/rate-limiter.service.js';
import {
  assertSafeAssertQuery,
  assertSafeSingleStatement,
  assertSafeWritableScript,
} from './sql-guard.js';
import { writeSchemaName } from './write-schema.js';

@Injectable()
export class ExecutionService implements OnModuleInit, OnModuleDestroy {
  private queueEvents!: QueueEvents;
  private readonly limits;
  private readonly jobTimeoutMs: number;
  private readonly redisConnection;

  constructor(
    @InjectQueue(EXECUTION_QUEUE) private readonly queue: Queue<ExecutionJobData>,
    private readonly adapters: AdapterRegistry,
    private readonly postgres: PostgresAdapter,
    private readonly rateLimiter: RateLimiterService,
    private readonly datasetAccess: DatasetAccessService,
    private readonly prisma: PrismaService,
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

    if (request.sandbox_mode === 'writable') {
      return this.runWritableRequest(request, options);
    }

    request.sql = assertSafeSingleStatement(request.sql);
    if (!request.dataset) {
      throw new BadRequestException('dataset is required for readonly runs');
    }

    const role =
      options.role ??
      (await this.datasetAccess.resolveLearnerAccess(request.dataset, options.user))
        .role;

    await this.rateLimiter.acquire(options.userKey);
    try {
      if (options.sync) {
        return this.runSync(
          {
            dialect: request.dialect,
            dataset: request.dataset,
            sql: request.sql,
          },
          role,
        );
      }
      return await this.enqueueAndWait(
        {
          dialect: request.dialect,
          dataset: request.dataset,
          sql: request.sql,
        },
        options.userKey,
        role,
      );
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

  /** Run a writable DDL/DML script in an ephemeral schema (checker / submit). */
  async runWritableScript(input: {
    ownerKey: string;
    taskSlug: string;
    script: string;
    seedSql?: string | null;
    assertSql?: string | null;
    role: 'learner' | 'checker';
  }): Promise<QueryResult> {
    const statements = assertSafeWritableScript(input.script);
    const assertSql = input.assertSql
      ? assertSafeAssertQuery(input.assertSql)
      : undefined;
    const schema = writeSchemaName(input.ownerKey, input.taskSlug);
    return this.postgres.runWritable({
      schema,
      seedSql: input.seedSql ?? undefined,
      statements,
      assertSql,
      limits: this.limits,
      role: input.role,
    });
  }

  private async runWritableRequest(
    request: RunQueryRequest,
    options: ExecutionRunOptions,
  ): Promise<QueryResult> {
    if (!options.user) {
      throw new BadRequestException('Sign in to use writable SQL practice');
    }
    const taskId = request.task_id;
    if (!taskId) {
      throw new BadRequestException('writable runs require task_id');
    }

    const task = await this.prisma.task.findUnique({
      where: { slug: taskId },
      select: {
        slug: true,
        sandboxMode: true,
        seedSql: true,
        assertSql: true,
        dialects: true,
      },
    });
    if (!task || task.sandboxMode !== 'writable') {
      throw new BadRequestException(`Task ${taskId} is not a writable kata`);
    }
    if (!task.dialects.includes('postgres')) {
      throw new BadRequestException('Writable tasks require postgres');
    }

    await this.rateLimiter.acquire(options.userKey);
    try {
      return await this.runWritableScript({
        ownerKey: options.user.id,
        taskSlug: task.slug,
        script: request.sql,
        seedSql: task.seedSql,
        assertSql: task.assertSql,
        role: 'learner',
      });
    } finally {
      await this.rateLimiter.release(options.userKey);
    }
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
    request: {
      dialect: RunQueryRequest['dialect'];
      dataset: string;
      sql: string;
    },
    userKey: string,
    role: SandboxRole,
  ): Promise<QueryResult> {
    const job = await this.queue.add(
      'run',
      {
        request: {
          dialect: request.dialect,
          dataset: request.dataset,
          sql: request.sql,
          sandbox_mode: 'readonly' as const,
        },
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
