export type Platform = 'mac' | 'other';

export interface Chord {
  key: string;
  /** True when binding used Mod (resolved to Meta on mac, Ctrl elsewhere). */
  mod: boolean;
  ctrl: boolean;
  meta: boolean;
  alt: boolean;
  shift: boolean;
}

export type Binding = Chord[];

export const SEQUENCE_TIMEOUT_MS = 1000;

export function detectPlatform(
  userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '',
): Platform {
  return /Mac|iPhone|iPad|iPod/i.test(userAgent) ? 'mac' : 'other';
}

export function isImeSafe(event: KeyboardEvent): boolean {
  return !event.isComposing && event.keyCode !== 229;
}

function normalizeKey(key: string, code?: string): string {
  if (key === ' ') return 'Space';
  if (key.length === 1 && /[a-zA-Z]/.test(key)) {
    return key.toLowerCase();
  }
  // Non-ASCII letter (e.g. Cyrillic) or Alt-modified macOS: fall back to code.
  if (key.length === 1 && !/[a-zA-Z0-9]/.test(key) && code?.startsWith('Key')) {
    return code.slice(3).toLowerCase();
  }
  if (code?.startsWith('Digit') && key.length === 1 && !/[0-9]/.test(key)) {
    return code.slice(5);
  }
  if (key === 'Esc' || key === 'esc') return 'Escape';
  return key;
}

export function parseChord(part: string): Chord {
  const tokens = part
    .split('+')
    .map((token) => token.trim())
    .filter(Boolean);
  if (tokens.length === 0) {
    throw new Error(`Empty chord: "${part}"`);
  }

  let ctrl = false;
  let meta = false;
  let alt = false;
  let shift = false;
  let mod = false;
  let key: string | null = null;

  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (lower === 'mod') {
      mod = true;
      continue;
    }
    if (lower === 'ctrl' || lower === 'control') {
      ctrl = true;
      continue;
    }
    if (lower === 'meta' || lower === 'cmd' || lower === 'command') {
      meta = true;
      continue;
    }
    if (lower === 'alt' || lower === 'option' || lower === 'opt') {
      alt = true;
      continue;
    }
    if (lower === 'shift') {
      shift = true;
      continue;
    }
    if (key !== null) {
      throw new Error(`Multiple keys in chord: "${part}"`);
    }
    key = normalizeKey(token);
  }

  if (key === null) {
    throw new Error(`Missing key in chord: "${part}"`);
  }

  return { key, mod, ctrl, meta, alt, shift };
}

/** Parse "Mod+Shift+Enter" or "g d" into a Binding. */
export function parseBinding(binding: string): Binding {
  const trimmed = binding.trim();
  if (!trimmed) {
    throw new Error('Empty binding');
  }
  const parts = trimmed.includes(' ')
    ? trimmed.split(/\s+/).filter(Boolean)
    : [trimmed];
  return parts.map(parseChord);
}

function resolveChord(chord: Chord, platform: Platform): Chord {
  if (!chord.mod) return chord;
  return {
    key: chord.key,
    mod: false,
    ctrl: platform === 'mac' ? chord.ctrl : true,
    meta: platform === 'mac' ? true : chord.meta,
    alt: chord.alt,
    shift: chord.shift,
  };
}

export function eventToChord(event: KeyboardEvent): Chord | null {
  if (!isImeSafe(event)) return null;
  // Chrome password autofill dispatches keydown with `key` unset.
  if (typeof event.key !== 'string' || event.key.length === 0) return null;
  const key = normalizeKey(event.key, event.code);
  if (
    key === 'Control' ||
    key === 'Meta' ||
    key === 'Alt' ||
    key === 'Shift'
  ) {
    return null;
  }
  return {
    key,
    mod: false,
    ctrl: event.ctrlKey,
    meta: event.metaKey,
    alt: event.altKey,
    shift: event.shiftKey,
  };
}

export function chordsEqual(a: Chord, b: Chord, platform: Platform): boolean {
  const left = resolveChord(a, platform);
  const right = resolveChord(b, platform);
  return (
    left.key === right.key &&
    left.ctrl === right.ctrl &&
    left.meta === right.meta &&
    left.alt === right.alt &&
    left.shift === right.shift
  );
}

export function bindingMatches(
  binding: Binding,
  chords: Chord[],
  platform: Platform,
): boolean {
  if (binding.length !== chords.length) return false;
  return binding.every((chord, index) =>
    chordsEqual(chord, chords[index]!, platform),
  );
}

export function bindingPrefixMatch(
  binding: Binding,
  chords: Chord[],
  platform: Platform,
): boolean {
  if (chords.length === 0 || chords.length > binding.length) return false;
  return chords.every((chord, index) =>
    chordsEqual(binding[index]!, chord, platform),
  );
}

export function formatChord(chord: Chord, platform: Platform): string {
  const resolved = resolveChord(chord, platform);
  const parts: string[] = [];
  if (platform === 'mac') {
    if (resolved.ctrl) parts.push('⌃');
    if (resolved.alt) parts.push('⌥');
    if (resolved.shift) parts.push('⇧');
    if (resolved.meta) parts.push('⌘');
  } else {
    if (resolved.ctrl) parts.push('Ctrl');
    if (resolved.alt) parts.push('Alt');
    if (resolved.shift) parts.push('Shift');
    if (resolved.meta) parts.push('Meta');
  }

  const keyLabels: Record<string, string> = {
    Escape: 'Esc',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Enter: 'Enter',
    Space: 'Space',
    Backspace: 'Backspace',
    Tab: 'Tab',
  };
  const keyLabel =
    keyLabels[resolved.key] ??
    (resolved.key.length === 1 ? resolved.key.toUpperCase() : resolved.key);

  if (platform === 'mac') {
    return `${parts.join('')}${keyLabel}`;
  }
  return [...parts, keyLabel].join('+');
}

export function formatBinding(
  binding: string | Binding,
  platform: Platform,
): string {
  const parsed = typeof binding === 'string' ? parseBinding(binding) : binding;
  return parsed.map((chord) => formatChord(chord, platform)).join(' ');
}

/** Serialize a chord for storage (canonical form prefers Mod). */
export function serializeChord(chord: Chord, platform: Platform): string {
  const parts: string[] = [];
  const resolved = resolveChord(chord, platform);
  const usesMod =
    chord.mod ||
    (platform === 'mac' && resolved.meta && !resolved.ctrl) ||
    (platform !== 'mac' && resolved.ctrl && !resolved.meta);

  if (usesMod) {
    parts.push('Mod');
    if (platform === 'mac' && resolved.ctrl) parts.push('Ctrl');
    if (platform !== 'mac' && resolved.meta) parts.push('Meta');
  } else {
    if (resolved.ctrl) parts.push('Ctrl');
    if (resolved.meta) parts.push('Meta');
  }
  if (resolved.alt) parts.push('Alt');
  if (resolved.shift) parts.push('Shift');
  parts.push(chord.key.length === 1 ? chord.key.toLowerCase() : chord.key);
  return parts.join('+');
}

export function serializeBinding(chords: Chord[], platform: Platform): string {
  return chords.map((chord) => serializeChord(chord, platform)).join(' ');
}

export function isSingleChord(binding: Binding): boolean {
  return binding.length === 1;
}

/** Monaco KeyMod / KeyCode helper — returns numeric keybinding or null if sequence. */
export function toMonacoKeybinding(
  binding: Binding,
  monaco: {
    KeyMod: {
      CtrlCmd: number;
      Shift: number;
      Alt: number;
      WinCtrl: number;
    };
    KeyCode: Record<string, number | string>;
  },
  platform: Platform,
): number | null {
  if (binding.length !== 1) return null;
  const chord = resolveChord(binding[0]!, platform);
  const keyCodeMap: Record<string, string> = {
    enter: 'Enter',
    escape: 'Escape',
    space: 'Space',
    tab: 'Tab',
    backspace: 'Backspace',
    arrowup: 'UpArrow',
    arrowdown: 'DownArrow',
    arrowleft: 'LeftArrow',
    arrowright: 'RightArrow',
    '[': 'BracketLeft',
    ']': 'BracketRight',
    '/': 'Slash',
    '?': 'Slash',
  };

  let keyCode: number | undefined;
  const codes = monaco.KeyCode as Record<string, number>;
  if (/^[a-z]$/i.test(chord.key)) {
    keyCode = codes[`Key${chord.key.toUpperCase()}`];
  } else if (/^[0-9]$/.test(chord.key)) {
    keyCode = codes[`Digit${chord.key}`];
  } else {
    const mapped = keyCodeMap[chord.key.toLowerCase()] ?? chord.key;
    keyCode = codes[mapped];
  }
  if (typeof keyCode !== 'number') return null;

  let result = keyCode;
  if (chord.ctrl || chord.meta) result |= monaco.KeyMod.CtrlCmd;
  if (chord.shift) result |= monaco.KeyMod.Shift;
  if (chord.alt) result |= monaco.KeyMod.Alt;
  return result;
}

export class ChordSequenceBuffer {
  private chords: Chord[] = [];
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly timeoutMs: number;

  constructor(timeoutMs = SEQUENCE_TIMEOUT_MS) {
    this.timeoutMs = timeoutMs;
  }

  push(chord: Chord): Chord[] {
    this.chords.push(chord);
    this.resetTimer();
    return [...this.chords];
  }

  peek(): Chord[] {
    return [...this.chords];
  }

  clear(): void {
    this.chords = [];
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private resetTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      this.chords = [];
      this.timer = null;
    }, this.timeoutMs);
  }
}
