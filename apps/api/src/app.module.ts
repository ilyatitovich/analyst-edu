import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import configuration from './config/configuration.js';
import type { AppConfig } from './config/configuration.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { CheckerModule } from './checker/checker.module.js';
import { ContentSyncModule } from './content/content-sync.module.js';
import { CurriculumModule } from './curriculum/curriculum.module.js';
import { DatasetsModule } from './datasets/datasets.module.js';
import { DiscussionsModule } from './discussions/discussions.module.js';
import { ExecutionModule } from './execution/execution.module.js';
import { FeedbackModule } from './feedback/feedback.module.js';
import { CheatsheetsModule } from './cheatsheets/cheatsheets.module.js';
import { MetricsModule } from './metrics/metrics.module.js';
import { MocksModule } from './mocks/mocks.module.js';
import { NotebooksModule } from './notebooks/notebooks.module.js';
import { PathsModule } from './paths/paths.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ProfilesModule } from './profiles/profiles.module.js';
import { ProgressModule } from './progress/progress.module.js';
import { UploadsModule } from './uploads/uploads.module.js';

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
    PrismaModule,
    AuthModule,
    CurriculumModule,
    ProgressModule,
    ProfilesModule,
    ContentSyncModule,
    DatasetsModule,
    ExecutionModule,
    CheckerModule,
    MetricsModule,
    CheatsheetsModule,
    MocksModule,
    NotebooksModule,
    PathsModule,
    UploadsModule,
    FeedbackModule,
    DiscussionsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
