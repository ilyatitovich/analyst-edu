import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { PathsController } from './paths.controller.js';
import { PathsService } from './paths.service.js';

@Module({
  imports: [PrismaModule, AuthModule],
  controllers: [PathsController],
  providers: [PathsService],
  exports: [PathsService],
})
export class PathsModule {}
