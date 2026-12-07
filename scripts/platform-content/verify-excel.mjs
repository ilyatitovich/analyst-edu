/**
 * Verify Excel kata answers with HyperFormula (GPL-v3 license key).
 * Used by generate.mjs so authored expected values match what the learner runtime computes.
 */
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(join(here, '../../apps/web/package.json'));
const { HyperFormula } = require('hyperformula');

const DEFAULT_SEED = {
  B2: 10,
  B3: 20,
  B4: 30,
  B5: 40,
};

function parseA1(addr) {
  const match = /^([A-Z]+)(\d+)$/.exec(String(addr).toUpperCase());
  if (!match) throw new Error(`Invalid cell ${addr}`);
  return {
    col: match[1].charCodeAt(0) - 65,
    row: Number(match[2]) - 1,
  };
}

/**
 * Evaluate a formula in B6 (or expected cell) against the standard B2:B5 seed.
 * @returns {number|string|boolean}
 */
export function evaluateExcelFormula(formula, expectedCell = 'B6', seed = DEFAULT_SEED) {
  const grid = Array.from({ length: 12 }, () =>
    Array.from({ length: 8 }, () => null),
  );
  const cells = { ...seed, [expectedCell.toUpperCase()]: formula };
  for (const [addr, value] of Object.entries(cells)) {
    const { row, col } = parseA1(addr);
    grid[row][col] = value === '' ? null : value;
  }
  const hf = HyperFormula.buildFromArray(grid, { licenseKey: 'gpl-v3' });
  const { row, col } = parseA1(expectedCell);
  const value = hf.getCellValue({ sheet: 0, col, row });
  if (value && typeof value === 'object' && 'type' in value) {
    throw new Error(`HyperFormula error for ${formula}: ${JSON.stringify(value)}`);
  }
  return value;
}

/**
 * Verify (and optionally rewrite) answers on excel tasks.
 * @param {Iterable<object>} tasks
 * @returns {{ checked: number, fixed: number }}
 */
export function verifyExcelAnswers(tasks) {
  let checked = 0;
  let fixed = 0;
  for (const task of tasks) {
    if (task.runtime !== 'excel' || !task.code) continue;
    const expectedCell = task.check?.expected_variable ?? 'B6';
    const got = evaluateExcelFormula(task.code, expectedCell);
    const expected = task.answers?.default;
    checked += 1;
    if (
      expected === undefined ||
      (typeof got === 'number' &&
        typeof expected === 'number' &&
        Math.abs(got - expected) > (task.check?.float_epsilon ?? 0.01)) ||
      (typeof got !== 'number' && got !== expected)
    ) {
      task.answers = { default: got };
      fixed += 1;
    }
  }
  return { checked, fixed };
}
