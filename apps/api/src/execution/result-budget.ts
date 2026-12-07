import type { ExecutionLimits, QueryCell, QueryResult } from '@analyst-edu/shared';
import { serializeCell } from './serialize-cell.js';

const DEFAULT_MAX_BYTES = 1_048_576;
const MAX_CELL_CHARS = 8_192;

/** Serialize and truncate a cell so a single value cannot blow the budget. */
export function serializeCellCapped(value: unknown): QueryCell {
  const cell = serializeCell(value);
  if (typeof cell === 'string' && cell.length > MAX_CELL_CHARS) {
    return `${cell.slice(0, MAX_CELL_CHARS)}…`;
  }
  return cell;
}

function cellBytes(cell: QueryCell): number {
  if (cell === null) return 4;
  if (typeof cell === 'boolean') return 5;
  if (typeof cell === 'number') return 24;
  return Buffer.byteLength(cell, 'utf8');
}

/**
 * Apply row + byte budgets to already-fetched array rows.
 * Returns truncated=true when either limit cuts the result short.
 */
export function applyResultBudget(
  columns: QueryResult['columns'],
  rawRows: unknown[][],
  limits: ExecutionLimits,
  durationMs: number,
): QueryResult {
  const maxRows = Math.max(1, Math.floor(limits.maxRows));
  const maxBytes = Math.max(
    1_024,
    Math.floor(limits.maxResultBytes ?? DEFAULT_MAX_BYTES),
  );

  const rows: QueryCell[][] = [];
  let bytes = 64; // column metadata overhead
  let truncated = rawRows.length > maxRows;

  for (let i = 0; i < rawRows.length && i < maxRows; i += 1) {
    const raw = rawRows[i] ?? [];
    const row: QueryCell[] = [];
    let rowBytes = 2;
    for (let c = 0; c < columns.length; c += 1) {
      const cell = serializeCellCapped(raw[c]);
      rowBytes += cellBytes(cell) + 1;
      row.push(cell);
    }
    if (bytes + rowBytes > maxBytes) {
      truncated = true;
      break;
    }
    bytes += rowBytes;
    rows.push(row);
  }

  return {
    columns,
    rows,
    durationMs,
    truncated,
    rowCount: rows.length,
  };
}
