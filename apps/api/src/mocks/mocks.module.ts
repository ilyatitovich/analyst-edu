import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MocksController } from './mocks.controller.js';
import { MocksService } from './mocks.service.js';

@Module({
  imports: [PrismaModule],
  controllers: [MocksController],
  providers: [MocksService],
  exports: [MocksService],
})
export class MocksModule {}
