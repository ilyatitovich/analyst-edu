import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ChordSequenceBuffer,
  bindingMatches,
  bindingPrefixMatch,
  eventToChord,
  formatBinding,
  isImeSafe,
  parseBinding,
  serializeBinding,
} from './keys';

function keyEvent(
  partial: Partial<KeyboardEvent> & { key: string },
): KeyboardEvent {
  return {
    key: partial.key,
    code: partial.code ?? '',
    ctrlKey: partial.ctrlKey ?? false,
    metaKey: partial.metaKey ?? false,
    altKey: partial.altKey ?? false,
    shiftKey: partial.shiftKey ?? false,
    isComposing: partial.isComposing ?? false,
    keyCode: partial.keyCode ?? 0,
  } as KeyboardEvent;
}

describe('parseBinding', () => {
  it('parses mod chords', () => {
    const [chord] = parseBinding('Mod+Shift+Enter');
    expect(chord).toMatchObject({
      key: 'Enter',
      mod: true,
      shift: true,
    });
  });

  it('parses sequences', () => {
    const binding = parseBinding('g d');
    expect(binding).toHaveLength(2);
    expect(binding[0]!.key).toBe('g');
    expect(binding[1]!.key).toBe('d');
  });
});

describe('formatBinding', () => {
  it('formats for mac', () => {
    expect(formatBinding('Mod+Shift+Enter', 'mac')).toBe('⇧⌘Enter');
  });

  it('formats for other', () => {
    expect(formatBinding('Mod+Shift+Enter', 'other')).toBe('Ctrl+Shift+Enter');
  });

  it('formats sequences', () => {
    expect(formatBinding('g d', 'other')).toBe('G D');
  });
});

describe('eventToChord', () => {
  it('falls back to code for Cyrillic', () => {
    const chord = eventToChord(
      keyEvent({ key: 'ф', code: 'KeyA', ctrlKey: true }),
    );
    expect(chord).toMatchObject({ key: 'a', ctrl: true });
  });

  it('returns null while composing', () => {
    expect(
      eventToChord(keyEvent({ key: 'a', isComposing: true })),
    ).toBeNull();
  });

  it('returns null for keyCode 229', () => {
    expect(eventToChord(keyEvent({ key: 'a', keyCode: 229 }))).toBeNull();
  });

  it('returns null when autofill omits key', () => {
    expect(
      eventToChord(keyEvent({ key: undefined as unknown as string })),
    ).toBeNull();
  });
});

describe('isImeSafe', () => {
  it('rejects composing events', () => {
    expect(isImeSafe(keyEvent({ key: 'Enter', isComposing: true }))).toBe(
      false,
    );
  });
});

describe('binding matching', () => {
  it('matches mod on other platform as ctrl', () => {
    const binding = parseBinding('Mod+Enter');
    const chords = [
      {
        key: 'Enter',
        mod: false,
        ctrl: true,
        meta: false,
        alt: false,
        shift: false,
      },
    ];
    expect(bindingMatches(binding, chords, 'other')).toBe(true);
    expect(bindingMatches(binding, chords, 'mac')).toBe(false);
  });

  it('matches sequence prefixes', () => {
    const binding = parseBinding('g d');
    const first = [
      {
        key: 'g',
        mod: false,
        ctrl: false,
        meta: false,
        alt: false,
        shift: false,
      },
    ];
    expect(bindingPrefixMatch(binding, first, 'other')).toBe(true);
    expect(bindingMatches(binding, first, 'other')).toBe(false);
  });
});

describe('serializeBinding', () => {
  it('prefers Mod for platform primary modifier', () => {
    expect(
      serializeBinding(
        [
          {
            key: 'k',
            mod: false,
            ctrl: true,
            meta: false,
            alt: false,
            shift: false,
          },
        ],
        'other',
      ),
    ).toBe('Mod+k');
  });
});

describe('ChordSequenceBuffer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('clears after timeout', () => {
    const buffer = new ChordSequenceBuffer(1000);
    buffer.push({
      key: 'g',
      mod: false,
      ctrl: false,
      meta: false,
      alt: false,
      shift: false,
    });
    expect(buffer.peek()).toHaveLength(1);
    vi.advanceTimersByTime(1000);
    expect(buffer.peek()).toHaveLength(0);
  });
});
