import { COMMAND_BY_ID, COMMANDS, type CommandScope } from './commands';
import {
  detectPlatform,
  parseBinding,
  serializeBinding,
  type Binding,
  type Platform,
} from './keys';

export const STORAGE_KEY = 'analyst-edu:keybindings:v1';

/** Browser-reserved combos that must not be remapped. */
export const RESERVED_BINDINGS = [
  'Mod+w',
  'Mod+t',
  'Mod+n',
  'Mod+l',
  'Mod+r',
  'Mod+Tab',
  'F5',
  'Mod+1',
  'Mod+2',
  'Mod+3',
  'Mod+4',
  'Mod+5',
  'Mod+6',
  'Mod+7',
  'Mod+8',
  'Mod+9',
] as const;

export type BindingOverrides = Record<string, string[]>;

type Listener = () => void;

function readRaw(): BindingOverrides {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return validateOverrides(parsed as Record<string, unknown>);
  } catch {
    return {};
  }
}

export function validateOverrides(
  input: Record<string, unknown>,
): BindingOverrides {
  const result: BindingOverrides = {};
  for (const [id, value] of Object.entries(input)) {
    if (!COMMAND_BY_ID[id]) continue;
    if (!Array.isArray(value)) continue;
    const bindings: string[] = [];
    let valid = true;
    for (const entry of value) {
      if (typeof entry !== 'string') {
        valid = false;
        break;
      }
      try {
        parseBinding(entry);
        bindings.push(entry);
      } catch {
        valid = false;
        break;
      }
    }
    if (valid) {
      result[id] = bindings;
    }
  }
  return result;
}

function writeRaw(overrides: BindingOverrides): void {
  if (typeof localStorage === 'undefined') return;
  if (Object.keys(overrides).length === 0) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(overrides));
  }
}

let cached = readRaw();
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function getOverrides(): BindingOverrides {
  return cached;
}

export function setOverrides(next: BindingOverrides): void {
  cached = validateOverrides(next);
  writeRaw(cached);
  emit();
}

export function setCommandBindings(commandId: string, bindings: string[]): void {
  if (!COMMAND_BY_ID[commandId]) return;
  const next = { ...cached };
  const defaults = COMMAND_BY_ID[commandId]!.defaultBindings;
  const same =
    bindings.length === defaults.length &&
    bindings.every((binding, index) => binding === defaults[index]);
  if (same) {
    delete next[commandId];
  } else {
    next[commandId] = bindings;
  }
  setOverrides(next);
}

export function resetCommandBindings(commandId: string): void {
  if (!(commandId in cached)) return;
  const next = { ...cached };
  delete next[commandId];
  setOverrides(next);
}

export function resetAllBindings(): void {
  setOverrides({});
}

export function disableCommand(commandId: string): void {
  setCommandBindings(commandId, []);
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): BindingOverrides {
  return cached;
}

/** Call from a browser effect to sync across tabs. */
export function attachStorageListener(): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cached = readRaw();
    emit();
  };
  window.addEventListener('storage', onStorage);
  return () => window.removeEventListener('storage', onStorage);
}

export function resolveBindings(
  commandId: string,
  overrides: BindingOverrides = cached,
): string[] {
  const command = COMMAND_BY_ID[commandId];
  if (!command) return [];
  if (Object.prototype.hasOwnProperty.call(overrides, commandId)) {
    return overrides[commandId] ?? [];
  }
  return command.defaultBindings;
}

export function resolveParsedBindings(
  commandId: string,
  overrides: BindingOverrides = cached,
): Binding[] {
  return resolveBindings(commandId, overrides).map(parseBinding);
}

export function isReservedBinding(
  binding: string,
  platform: Platform = detectPlatform(),
): boolean {
  let parsed: Binding;
  try {
    parsed = parseBinding(binding);
  } catch {
    return false;
  }
  const canonical = serializeBinding(parsed, platform).toLowerCase();
  return RESERVED_BINDINGS.some((reserved) => {
    try {
      return (
        serializeBinding(parseBinding(reserved), platform).toLowerCase() ===
        canonical
      );
    } catch {
      return false;
    }
  });
}

export interface BindingConflict {
  commandId: string;
  otherCommandId: string;
  binding: string;
}

function scopesOverlap(a: CommandScope, b: CommandScope): boolean {
  if (a === b) return true;
  // global and modal layer over everything
  if (a === 'global' || b === 'global') return true;
  if (a === 'modal' || b === 'modal') return true;
  // list helpers can be active on any page
  if (a === 'list' || b === 'list') return true;
  // page scopes (workspace / playground / metrics) are mutually exclusive
  return false;
}

export function findConflicts(
  scopes: Iterable<CommandScope>,
  overrides: BindingOverrides = cached,
  platform: Platform = detectPlatform(),
): BindingConflict[] {
  const scopeSet = new Set(scopes);
  const commands = COMMANDS.filter((command) => scopeSet.has(command.scope));
  const seen: { commandId: string; scope: CommandScope; key: string }[] = [];
  const conflicts: BindingConflict[] = [];

  for (const command of commands) {
    for (const binding of resolveBindings(command.id, overrides)) {
      let key: string;
      try {
        key = serializeBinding(parseBinding(binding), platform).toLowerCase();
      } catch {
        continue;
      }
      for (const other of seen) {
        if (other.key !== key) continue;
        if (!scopesOverlap(command.scope, other.scope)) continue;
        conflicts.push({
          commandId: command.id,
          otherCommandId: other.commandId,
          binding,
        });
      }
      seen.push({ commandId: command.id, scope: command.scope, key });
    }
  }

  return conflicts;
}

export function getAllResolved(
  overrides: BindingOverrides = cached,
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  for (const command of COMMANDS) {
    result[command.id] = resolveBindings(command.id, overrides);
  }
  return result;
}
