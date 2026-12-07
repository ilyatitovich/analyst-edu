import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { PathsService } from '../paths/paths.service.js';
import { ContentSyncService } from './content-sync.service.js';

async function main(): Promise<void> {
  const logger = new Logger('content:sync');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const sync = app.get(ContentSyncService);
    const summary = await sync.sync(process.env.CONTENT_ROOT);
    const paths = app.get(PathsService);
    const pathCount = await paths.syncFromContent();
    logger.log(
      `Synced ${summary.tracks} tracks, ${summary.skills} skills, ${summary.tasks} tasks, ${summary.metrics} metrics, ${summary.datasets} datasets, ${pathCount} career paths from ${summary.contentRoot}`,
    );
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
