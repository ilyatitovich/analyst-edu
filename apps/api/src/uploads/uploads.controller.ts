import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { UploadDatasetMetaSchema } from '@analyst-edu/shared';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { UploadsService } from './uploads.service.js';

@Controller('uploads')
export class UploadsController {
  constructor(private readonly uploads: UploadsService) {}

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  listMine(@CurrentUser() user: AuthUser) {
    return this.uploads.listMine(user);
  }

  @Get('public')
  listPublic() {
    return this.uploads.listPublic();
  }

  @Post('csv')
  @UseGuards(JwtAuthGuard)
  async uploadCsv(
    @CurrentUser() user: AuthUser,
    @Body() body: unknown,
    @Req() _req: Request,
  ) {
    if (!body || typeof body !== 'object') {
      throw new BadRequestException('Expected JSON body');
    }
    const record = body as Record<string, unknown>;
    const meta = UploadDatasetMetaSchema.parse({
      title: record.title,
      slug: record.slug,
      isPublic: record.isPublic ?? false,
    });
    if (typeof record.csv !== 'string' || record.csv.length < 1) {
      throw new BadRequestException('csv text is required');
    }
    return this.uploads.uploadCsv(user, meta, record.csv);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.uploads.remove(user, id);
    return { ok: true };
  }
}
