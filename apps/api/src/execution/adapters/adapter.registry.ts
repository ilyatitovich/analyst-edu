import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import type { Dialect } from '@analyst-edu/shared';
import { DIALECT_ADAPTERS } from '../constants.js';
import type { DialectAdapter } from './dialect-adapter.js';

@Injectable()
export class AdapterRegistry {
  private readonly byDialect: Map<string, DialectAdapter>;

  constructor(@Inject(DIALECT_ADAPTERS) adapters: DialectAdapter[]) {
    this.byDialect = new Map(adapters.map((adapter) => [adapter.dialect, adapter]));
  }

  get(dialect: Exclude<Dialect, 'mysql'>): DialectAdapter {
    const adapter = this.byDialect.get(dialect);
    if (!adapter) {
      throw new BadRequestException(`Unsupported dialect: ${dialect}`);
    }
    return adapter;
  }
}
