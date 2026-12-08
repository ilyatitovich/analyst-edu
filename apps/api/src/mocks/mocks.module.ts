import { Module } from '@nestjs/common';
import { PathsModule } from '../paths/paths.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { MocksController } from './mocks.controller.js';
import { MocksService } from './mocks.service.js';

@Module({
  imports: [PrismaModule, PathsModule],
  controllers: [MocksController],
  providers: [MocksService],
  exports: [MocksService],
})
export class MocksModule {}
