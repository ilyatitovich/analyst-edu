import { Module } from '@nestjs/common';
import { CheatsheetsController } from './cheatsheets.controller.js';
import { CheatsheetsService } from './cheatsheets.service.js';

@Module({
  controllers: [CheatsheetsController],
  providers: [CheatsheetsService],
  exports: [CheatsheetsService],
})
export class CheatsheetsModule {}
