import { Module } from '@nestjs/common';
import { ExecutionModule } from '../execution/execution.module.js';
import { CheckerService } from './checker.service.js';

@Module({
  imports: [ExecutionModule],
  providers: [CheckerService],
  exports: [CheckerService],
})
export class CheckerModule {}
