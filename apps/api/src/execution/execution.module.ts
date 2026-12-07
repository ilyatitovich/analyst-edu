import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { Redis } from 'ioredis';
import type { AppConfig } from '../config/configuration.js';
import { AdapterRegistry } from './adapters/adapter.registry.js';
import { ClickHouseAdapter } from './adapters/clickhouse.adapter.js';
import type { DialectAdapter } from './adapters/dialect-adapter.js';
import { MySqlAdapter } from './adapters/mysql.adapter.js';
import { PostgresAdapter } from './adapters/postgres.adapter.js';
import { DIALECT_ADAPTERS, EXECUTION_QUEUE, REDIS_CLIENT } from './constants.js';
import { AuthModule } from '../auth/auth.module.js';
import { DatasetAccessService } from './dataset-access.service.js';
import { ExecutionController } from './execution.controller.js';
import { ExecutionProcessor } from './execution.processor.js';
import { ExecutionService } from './execution.service.js';
import { RateLimiterService } from './limits/rate-limiter.service.js';

/**
 * BullMQ decision (Wave E): keep the worker in-process for local/MVP deploys.
 * A separate worker process would isolate OOM from SQL result spikes but adds
 * ops complexity; checker already bypasses the queue via runSync. Revisit when
 * multi-replica API pods need shared rate limits / true isolation.
 */
@Module({
  imports: [
    ConfigModule,
    AuthModule,
    ThrottlerModule.forRoot({
      throttlers: [{ name: 'default', ttl: 60_000, limit: 60 }],
    }),
    BullModule.registerQueue({
      name: EXECUTION_QUEUE,
      defaultJobOptions: {
        removeOnComplete: 100,
        removeOnFail: 50,
      },
    }),
  ],
  controllers: [ExecutionController],
  providers: [
    DatasetAccessService,
    PostgresAdapter,
    ClickHouseAdapter,
    MySqlAdapter,
    {
      provide: DIALECT_ADAPTERS,
      useFactory: (
        postgres: PostgresAdapter,
        clickhouse: ClickHouseAdapter,
        mysql: MySqlAdapter,
      ): DialectAdapter[] => [postgres, clickhouse, mysql],
      inject: [PostgresAdapter, ClickHouseAdapter, MySqlAdapter],
    },
    AdapterRegistry,
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const redis = config.get('redis', { infer: true });
        return new Redis({
          host: redis.host,
          port: redis.port,
          maxRetriesPerRequest: null,
          enableReadyCheck: true,
        });
      },
    },
    RateLimiterService,
    ExecutionService,
    ExecutionProcessor,
  ],
  exports: [ExecutionService, AdapterRegistry],
})
export class ExecutionModule {}