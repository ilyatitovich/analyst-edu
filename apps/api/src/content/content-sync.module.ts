import { Module } from '@nestjs/common';
import { ContentSyncService } from './content-sync.service.js';

@Module({
  providers: [ContentSyncService],
  exports: [ContentSyncService],
})
export class ContentSyncModule {}
