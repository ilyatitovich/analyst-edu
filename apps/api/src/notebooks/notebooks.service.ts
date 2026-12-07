import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  NotebookCreateSchema,
  NotebookUpdateSchema,
  type NotebookDetail,
  type NotebookSummary,
} from '@analyst-edu/shared';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class NotebooksService {
  constructor(private readonly prisma: PrismaService) {}

  async listMine(user: AuthUser): Promise<NotebookSummary[]> {
    const rows = await this.prisma.notebook.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: 'desc' },
    });
    return rows.map(toSummary);
  }

  async get(user: AuthUser, id: string): Promise<NotebookDetail> {
    const row = await this.prisma.notebook.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Notebook not found');
    if (row.userId !== user.id) throw new ForbiddenException();
    return toDetail(row);
  }

  async create(user: AuthUser, raw: unknown): Promise<NotebookDetail> {
    const input = NotebookCreateSchema.parse(raw);
    let taskId: string | null = null;
    if (input.taskId) {
      const task = await this.prisma.task.findUnique({
        where: { slug: input.taskId },
        select: { id: true, notebookJson: true, dataset: { select: { slug: true } } },
      });
      if (!task) throw new NotFoundException(`Task ${input.taskId} not found`);
      taskId = task.id;
      if ((!input.cells || input.cells.length === 0) && task.notebookJson) {
        input.cells = task.notebookJson as typeof input.cells;
      }
      if (!input.dataset && task.dataset?.slug) {
        input.dataset = task.dataset.slug;
      }
    }
    const row = await this.prisma.notebook.create({
      data: {
        userId: user.id,
        title: input.title,
        dataset: input.dataset ?? null,
        cellsJson: input.cells ?? [],
        taskId,
      },
    });
    return toDetail(row);
  }

  async update(
    user: AuthUser,
    id: string,
    raw: unknown,
  ): Promise<NotebookDetail> {
    const input = NotebookUpdateSchema.parse(raw);
    const existing = await this.prisma.notebook.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Notebook not found');
    if (existing.userId !== user.id) throw new ForbiddenException();

    const row = await this.prisma.notebook.update({
      where: { id },
      data: {
        title: input.title ?? undefined,
        dataset:
          input.dataset === undefined ? undefined : input.dataset,
        cellsJson: input.cells ?? undefined,
      },
    });
    return toDetail(row);
  }

  async remove(user: AuthUser, id: string): Promise<{ ok: true }> {
    const existing = await this.prisma.notebook.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Notebook not found');
    if (existing.userId !== user.id) throw new ForbiddenException();
    await this.prisma.notebook.delete({ where: { id } });
    return { ok: true };
  }

  /** Export as nbformat 4 JSON. */
  async exportIpynb(user: AuthUser, id: string): Promise<object> {
    const detail = await this.get(user, id);
    return {
      nbformat: 4,
      nbformat_minor: 5,
      metadata: {
        kernelspec: {
          display_name: 'Python (Pyodide)',
          language: 'python',
          name: 'python3',
        },
        language_info: { name: 'python' },
        analyst_edu: { dataset: detail.dataset },
      },
      cells: detail.cells.map((cell) => {
        if (cell.type === 'markdown') {
          return {
            cell_type: 'markdown',
            metadata: { id: cell.id },
            source: cell.source.split('\n').map((l, i, a) =>
              i < a.length - 1 ? `${l}\n` : l,
            ),
          };
        }
        if (cell.type === 'sql') {
          return {
            cell_type: 'code',
            metadata: {
              id: cell.id,
              analyst_edu: {
                type: 'sql',
                dialect: cell.dialect,
                bindAs: cell.bindAs,
              },
            },
            execution_count: cell.executionCount ?? null,
            outputs: [],
            source: cell.source.split('\n').map((l, i, a) =>
              i < a.length - 1 ? `${l}\n` : l,
            ),
          };
        }
        return {
          cell_type: 'code',
          metadata: { id: cell.id },
          execution_count: cell.executionCount ?? null,
          outputs: [],
          source: cell.source.split('\n').map((l, i, a) =>
            i < a.length - 1 ? `${l}\n` : l,
          ),
        };
      }),
    };
  }

  async importIpynb(
    user: AuthUser,
    raw: { title?: string; notebook: { cells?: unknown[] } },
  ): Promise<NotebookDetail> {
    const cells = (raw.notebook.cells ?? []).map((cell, index) => {
      const c = cell as {
        cell_type?: string;
        source?: string | string[];
        metadata?: {
          id?: string;
          analyst_edu?: { type?: string; dialect?: string; bindAs?: string };
        };
      };
      const source = Array.isArray(c.source) ? c.source.join('') : (c.source ?? '');
      const id = c.metadata?.id ?? `cell-${index + 1}`;
      if (c.cell_type === 'markdown') {
        return { id, type: 'markdown' as const, source };
      }
      if (c.metadata?.analyst_edu?.type === 'sql') {
        return {
          id,
          type: 'sql' as const,
          source,
          dialect: (c.metadata.analyst_edu.dialect as 'postgres') ?? 'postgres',
          bindAs: c.metadata.analyst_edu.bindAs,
        };
      }
      return { id, type: 'python' as const, source };
    });
    return this.create(user, {
      title: raw.title ?? 'Imported notebook',
      cells,
    });
  }
}

function toSummary(row: {
  id: string;
  title: string;
  dataset: string | null;
  taskId: string | null;
  createdAt: Date;
  updatedAt: Date;
}): NotebookSummary {
  return {
    id: row.id,
    title: row.title,
    dataset: row.dataset,
    taskId: row.taskId,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toDetail(row: {
  id: string;
  title: string;
  dataset: string | null;
  taskId: string | null;
  cellsJson: unknown;
  createdAt: Date;
  updatedAt: Date;
}): NotebookDetail {
  return {
    ...toSummary(row),
    cells: Array.isArray(row.cellsJson)
      ? (row.cellsJson as NotebookDetail['cells'])
      : [],
  };
}
