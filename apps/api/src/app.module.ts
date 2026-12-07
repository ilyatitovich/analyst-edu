import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import configuration from './config/configuration.js';
import type { AppConfig } from './config/configuration.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { CheckerModule } from './checker/checker.module.js';
import { ExecutionModule } from './execution/execution.module.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const repoRootEnv = join(here, '../../../.env');
const cwdEnv = join(process.cwd(), '.env');

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
      envFilePath: [cwdEnv, repoRootEnv, join(process.cwd(), '../../.env')],
    }),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<AppConfig, true>) => {
        const redis = config.get('redis', { infer: true });
        return {
          connection: {
            host: redis.host,
            port: redis.port,
            maxRetriesPerRequest: null,
          },
        };
      },
    }),
    ExecutionModule,
    CheckerModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
