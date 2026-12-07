import { Module } from '@nestjs/common';
import { CheckerModule } from '../checker/checker.module.js';
import { ProgressController } from './progress.controller.js';
import { ProgressService } from './progress.service.js';
import { RewardsService } from './rewards.service.js';

@Module({
  imports: [CheckerModule],
  controllers: [ProgressController],
  providers: [ProgressService, RewardsService],
  exports: [ProgressService],
})
export class ProgressModule {}
