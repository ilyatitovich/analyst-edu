import {
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import type {
  CheatsheetDetail,
  CheatsheetSummary,
} from '@analyst-edu/shared';
import { loadCheatsheets } from '../content/load-cheatsheets.js';

@Injectable()
export class CheatsheetsService implements OnModuleInit {
  private sheets: CheatsheetDetail[] = [];
  private bySlug = new Map<string, CheatsheetDetail>();

  async onModuleInit(): Promise<void> {
    await this.reload();
  }

  async reload(): Promise<void> {
    const loaded = await loadCheatsheets();
    this.sheets = loaded;
    this.bySlug = new Map(loaded.map((sheet) => [sheet.slug, sheet]));
  }

  list(): CheatsheetSummary[] {
    return this.sheets.map((sheet) => this.toSummary(sheet));
  }

  get(slug: string): CheatsheetDetail {
    const sheet = this.bySlug.get(slug);
    if (!sheet) {
      throw new NotFoundException(`Cheatsheet ${slug} not found`);
    }
    return sheet;
  }

  private toSummary(sheet: CheatsheetDetail): CheatsheetSummary {
    return {
      slug: sheet.slug,
      title: sheet.title,
      description: sheet.description,
      trackSlug: sheet.trackSlug,
      tags: sheet.tags,
      sortOrder: sheet.sortOrder,
    };
  }
}
