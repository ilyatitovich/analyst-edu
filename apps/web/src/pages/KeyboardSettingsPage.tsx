import { useCallback, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Kbd } from '../components/Kbd';
import {
  COMMANDS,
  findConflicts,
  isReservedBinding,
  isSingleChord,
  parseBinding,
  resetAllBindings,
  resetCommandBindings,
  resolveBindings,
  serializeBinding,
  setCommandBindings,
  useKeyboard,
  useKeyboardLayer,
  type CommandDefinition,
  type Platform,
} from '../keyboard';
import {
  ChordSequenceBuffer,
  eventToChord,
} from '../keyboard/keys';

export function KeyboardSettingsPage() {
  const { platform, overrides } = useKeyboard();
  const [, bump] = useState(0);
  const refresh = () => bump((n) => n + 1);

  const conflicts = useMemo(
    () =>
      findConflicts(
        [
          'global',
          'workspace',
          'playground',
          'notebook',
          'metrics',
          'list',
          'modal',
        ],
        overrides,
        platform,
      ),
    [overrides, platform],
  );

  const conflictByCommand = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const conflict of conflicts) {
      const list = map.get(conflict.commandId) ?? [];
      list.push(
        `${conflict.binding} also used by ${conflict.otherCommandId}`,
      );
      map.set(conflict.commandId, list);
      const other = map.get(conflict.otherCommandId) ?? [];
      other.push(
        `${conflict.binding} also used by ${conflict.commandId}`,
      );
      map.set(conflict.otherCommandId, other);
    }
    return map;
  }, [conflicts]);

  const groups = useMemo(() => {
    const map = new Map<string, CommandDefinition[]>();
    for (const command of COMMANDS) {
      if (command.hidden) continue;
      const list = map.get(command.group) ?? [];
      list.push(command);
      map.set(command.group, list);
    }
    return [...map.entries()];
  }, []);

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <p className="text-sm font-medium text-teal-700">
        <Link to="/" className="hover:underline">
          Dashboard
        </Link>
        <span aria-hidden="true"> / </span>
        Settings
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
            Keyboard shortcuts
          </h1>
          <p className="mt-2 text-slate-600">
            Customize bindings. Empty means disabled. Editor commands need a
            single chord (not a sequence).
          </p>
        </div>
        <button
          type="button"
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          onClick={() => {
            resetAllBindings();
            refresh();
          }}
        >
          Reset all
        </button>
      </div>

      <div className="mt-8 space-y-8">
        {groups.map(([group, commands]) => (
          <section key={group}>
            <h2 className="mb-3 text-sm font-semibold tracking-wide text-slate-500 uppercase">
              {group}
            </h2>
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white/90">
              {commands.map((command) => (
                <CommandRow
                  key={command.id}
                  command={command}
                  platform={platform}
                  bindings={resolveBindings(command.id, overrides)}
                  warnings={conflictByCommand.get(command.id) ?? []}
                  onChange={refresh}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}

function CommandRow({
  command,
  platform,
  bindings,
  warnings,
  onChange,
}: {
  command: CommandDefinition;
  platform: Platform;
  bindings: string[];
  warnings: string[];
  onChange: () => void;
}) {
  const [recording, setRecording] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useKeyboardLayer(recording, () => setRecording(false));

  const onRecord = useCallback(() => {
    setError(null);
    setRecording(true);
    const buffer = new ChordSequenceBuffer(800);
    let finished = false;

    const finish = (chords: ReturnType<typeof eventToChord>[]) => {
      if (finished) return;
      finished = true;
      window.removeEventListener('keydown', onKeyDown, true);
      setRecording(false);
      const valid = chords.filter(
        (chord): chord is NonNullable<typeof chord> => chord != null,
      );
      if (!valid.length) return;
      try {
        const binding = serializeBinding(valid, platform);
        if (isReservedBinding(binding, platform)) {
          setError(`Reserved by the browser: ${binding}`);
          return;
        }
        const parsed = parseBinding(binding);
        if (command.editor && !isSingleChord(parsed)) {
          setError('Editor commands must use a single chord, not a sequence.');
          return;
        }
        setCommandBindings(command.id, [binding]);
        onChange();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Invalid binding');
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finished = true;
        window.removeEventListener('keydown', onKeyDown, true);
        setRecording(false);
        return;
      }
      const chord = eventToChord(event);
      if (!chord) return;
      event.preventDefault();
      event.stopPropagation();
      const chords = buffer.push(chord);
      // End sequence after second chord or if chord has a modifier (except shift for ?)
      if (
        chords.length >= 2 ||
        chord.ctrl ||
        chord.meta ||
        chord.alt ||
        (chord.shift && chord.key !== '/')
      ) {
        finish(chords);
        return;
      }
      // Wait briefly for a second key in a sequence
      window.setTimeout(() => {
        if (!finished && buffer.peek().length === chords.length) {
          finish(buffer.peek());
        }
      }, 700);
    };

    window.addEventListener('keydown', onKeyDown, true);
  }, [command.editor, command.id, onChange, platform]);

  return (
    <li className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="font-medium text-slate-900">{command.title}</p>
        <p className="text-xs text-slate-500">
          {command.id}
          {command.editor ? ' · editor' : ''}
          {command.allowInEditable ? ' · works in inputs' : ''}
        </p>
        {warnings.length ? (
          <p className="mt-1 text-xs text-amber-700" role="status">
            {warnings[0]}
          </p>
        ) : null}
        {error ? (
          <p className="mt-1 text-xs text-rose-700" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {bindings.length === 0 ? (
          <span className="text-xs text-slate-400">Disabled</span>
        ) : (
          bindings.map((binding) => <Kbd key={binding} binding={binding} />)
        )}
        <button
          type="button"
          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          onClick={onRecord}
          aria-pressed={recording}
        >
          {recording ? 'Press keys…' : 'Record'}
        </button>
        <button
          type="button"
          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
          onClick={() => {
            resetCommandBindings(command.id);
            onChange();
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs text-slate-600 hover:bg-slate-50"
          onClick={() => {
            setCommandBindings(command.id, []);
            onChange();
          }}
        >
          Disable
        </button>
      </div>
    </li>
  );
}
