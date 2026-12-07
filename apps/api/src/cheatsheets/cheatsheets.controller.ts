import { Controller, Get, Param } from '@nestjs/common';
import { CheatsheetsService } from './cheatsheets.service.js';

@Controller('cheatsheets')
export class CheatsheetsController {
  constructor(private readonly cheatsheets: CheatsheetsService) {}

  @Get()
  list() {
    return this.cheatsheets.list();
  }

  @Get(':slug')
  get(@Param('slug') slug: string) {
    return this.cheatsheets.get(slug);
  }
}
