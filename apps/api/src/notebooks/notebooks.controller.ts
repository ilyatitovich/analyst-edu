import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { NotebooksService } from './notebooks.service.js';

@Controller('notebooks')
@UseGuards(JwtAuthGuard)
export class NotebooksController {
  constructor(private readonly notebooks: NotebooksService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.notebooks.listMine(user);
  }

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.notebooks.create(user, body);
  }

  @Post('import')
  importIpynb(@CurrentUser() user: AuthUser, @Body() body: unknown) {
    return this.notebooks.importIpynb(
      user,
      body as { title?: string; notebook: { cells?: unknown[] } },
    );
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notebooks.get(user, id);
  }

  @Get(':id/export.ipynb')
  exportIpynb(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notebooks.exportIpynb(user, id);
  }

  @Patch(':id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: unknown,
  ) {
    return this.notebooks.update(user, id, body);
  }

  @Delete(':id')
  remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.notebooks.remove(user, id);
  }
}
