import { beforeEach, describe, expect, it } from 'vitest';
import {
  STORAGE_KEY,
  findConflicts,
  getOverrides,
  isReservedBinding,
  resetAllBindings,
  resolveBindings,
  setCommandBindings,
  setOverrides,
  validateOverrides,
} from './bindings-store';

describe('validateOverrides', () => {
  it('drops unknown ids and bad bindings', () => {
    const result = validateOverrides({
      'system.help': ['?'],
      'nope.missing': ['a'],
      'system.palette': ['not a++valid'],
      'nav.dashboard': 'g d',
    });
    expect(result).toEqual({ 'system.help': ['?'] });
  });

  it('allows empty array (disabled)', () => {
    expect(validateOverrides({ 'system.help': [] })).toEqual({
      'system.help': [],
    });
  });
});

describe('bindings store', () => {
  beforeEach(() => {
    localStorage.clear();
    resetAllBindings();
  });

  it('merges defaults with overrides', () => {
    expect(resolveBindings('workspace.run')).toEqual(['Mod+Enter']);
    setCommandBindings('workspace.run', ['Mod+r']);
    expect(resolveBindings('workspace.run')).toEqual(['Mod+r']);
    expect(getOverrides()).toEqual({ 'workspace.run': ['Mod+r'] });
    expect(localStorage.getItem(STORAGE_KEY)).toContain('workspace.run');
  });

  it('removing override restores default when set to default', () => {
    setCommandBindings('workspace.run', ['Mod+r']);
    setCommandBindings('workspace.run', ['Mod+Enter']);
    expect(getOverrides()['workspace.run']).toBeUndefined();
  });

  it('detects reserved bindings', () => {
    expect(isReservedBinding('Mod+w', 'other')).toBe(true);
    expect(isReservedBinding('Mod+Enter', 'other')).toBe(false);
  });

  it('ignores same binding across exclusive page scopes', () => {
    const conflicts = findConflicts(
      ['workspace', 'playground'],
      {},
      'other',
    );
    expect(
      conflicts.some(
        (c) =>
          c.commandId.includes('run') && c.otherCommandId.includes('run'),
      ),
    ).toBe(false);
  });

  it('finds conflicts with global scope', () => {
    setOverrides({
      'nav.dashboard': ['Mod+Enter'],
    });
    const conflicts = findConflicts(
      ['global', 'workspace'],
      getOverrides(),
      'other',
    );
    expect(
      conflicts.some(
        (c) =>
          c.commandId === 'nav.dashboard' ||
          c.otherCommandId === 'nav.dashboard',
      ),
    ).toBe(true);
  });
});
