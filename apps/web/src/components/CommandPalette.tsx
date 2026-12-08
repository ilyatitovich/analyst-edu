import {
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from 'react';
import { useNavigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Dialog } from './Dialog';
import { Kbd } from './Kbd';
import {
  COMMANDS,
  fuzzyFilter,
  isImeSafe,
  useKeyboard,
} from '../keyboard';
import { api } from '../lib/api';

type PaletteItem = {
  id: string;
  label: string;
  group: string;
  shortcut?: string;
  /** Extra text matched by search (e.g. metric slug / short name). */
  keywords?: string;
  run: () => void;
};

export function CommandPalette() {
  const { paletteOpen, setPaletteOpen } = useKeyboard();
  return (
    <Dialog
      open={paletteOpen}
      onClose={() => setPaletteOpen(false)}
      title="Command palette"
      className="w-[min(36rem,calc(100vw-2rem))]"
    >
      {paletteOpen ? (
        <PaletteBody key="open" onClose={() => setPaletteOpen(false)} />
      ) : null}
    </Dialog>
  );
}

function PaletteBody({ onClose }: { onClose: () => void }) {
  const { runCommand, getBindings, scopes } = useKeyboard();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();

  const track = useQuery({
    queryKey: ['curriculum', 'tracks', 'sql'],
    queryFn: () => api.getTrack('sql'),
  });
  const metrics = useQuery({
    queryKey: ['metrics', 'list', '', '', ''],
    queryFn: () => api.listMetrics(),
  });
  const cheatsheets = useQuery({
    queryKey: ['cheatsheets', 'list'],
    queryFn: api.listCheatsheets,
  });
  const tasks = useQuery({
    queryKey: ['curriculum', 'tasks', 'sql'],
    queryFn: () => api.listTasks('sql'),
  });

  const items = useMemo(() => {
    const result: PaletteItem[] = [];

    for (const command of COMMANDS) {
      if (command.hidden) continue;
      if (!scopes.has(command.scope) && command.scope !== 'global') continue;
      const bindings = getBindings(command.id);
      if (!bindings.length && command.id !== 'system.help') continue;
      result.push({
        id: `cmd:${command.id}`,
        label: command.title,
        group: command.group,
        shortcut: bindings[0],
        run: () => {
          onClose();
          queueMicrotask(() => runCommand(command.id));
        },
      });
    }

    const go = (path: string, label: string) => {
      result.push({
        id: `nav:${path}`,
        label,
        group: 'Go to',
        run: () => {
          onClose();
          void navigate(path);
        },
      });
    };
    go('/', 'Dashboard');
    go('/learn/sql', 'Learn SQL');
    go('/metrics', 'Metrics dictionary');
    go('/cheatsheets', 'Cheat sheets');
    go('/playground', 'SQL playground');
    go('/settings/keyboard', 'Keyboard settings');

    for (const skill of track.data?.skills ?? []) {
      result.push({
        id: `skill:${skill.slug}`,
        label: skill.title,
        group: 'Skills',
        run: () => {
          onClose();
          void navigate(`/learn/sql/${skill.slug}`);
        },
      });
    }

    for (const task of tasks.data ?? []) {
      result.push({
        id: `task:${task.id}`,
        label: `${task.title} (${task.skillSlug})`,
        group: 'Katas',
        run: () => {
          onClose();
          void navigate(`/tasks/${task.id}`);
        },
      });
    }

    for (const metric of metrics.data ?? []) {
      result.push({
        id: `metric:${metric.slug}`,
        label: metric.title,
        group: 'Metrics',
        keywords: metric.slug,
        run: () => {
          onClose();
          void navigate(`/metrics/${metric.slug}`);
        },
      });
    }

    for (const sheet of cheatsheets.data ?? []) {
      result.push({
        id: `cheatsheet:${sheet.slug}`,
        label: sheet.title,
        group: 'Cheat sheets',
        run: () => {
          onClose();
          void navigate(`/cheatsheets/${sheet.slug}`);
        },
      });
    }

    return fuzzyFilter(
      result,
      query,
      (item) =>
        `${item.label} ${item.group}${item.keywords ? ` ${item.keywords}` : ''}`,
    );
  }, [
    cheatsheets.data,
    getBindings,
    metrics.data,
    navigate,
    onClose,
    query,
    runCommand,
    scopes,
    tasks.data,
    track.data?.skills,
  ]);

  const safeActive =
    items.length === 0 ? 0 : Math.min(active, items.length - 1);

  const onKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (!isImeSafe(event.nativeEvent)) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((index) => Math.min(items.length - 1, index + 1));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((index) => Math.max(0, index - 1));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      items[safeActive]?.run();
    }
  };

  const activeId = items[safeActive]
    ? `${listId}-${items[safeActive]!.id}`
    : undefined;

  return (
    <>
      <div className="border-b border-slate-200 p-3">
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={activeId}
          aria-autocomplete="list"
          placeholder="Search commands, skills, katas, metrics, cheat sheets…"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
        />
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Commands"
        className="max-h-[min(60vh,24rem)] overflow-y-auto py-1"
      >
        {items.length === 0 ? (
          <li className="px-4 py-6 text-sm text-slate-500">No matches.</li>
        ) : (
          items.map((item, index) => (
            <li
              key={item.id}
              id={`${listId}-${item.id}`}
              role="option"
              aria-selected={index === safeActive}
              className={[
                'flex cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm',
                index === safeActive
                  ? 'bg-teal-50 text-teal-950'
                  : 'text-slate-800',
              ].join(' ')}
              onMouseEnter={() => setActive(index)}
              onClick={() => item.run()}
            >
              <span className="min-w-0">
                <span className="block font-medium">{item.label}</span>
                <span className="text-xs text-slate-500">{item.group}</span>
              </span>
              {item.shortcut ? <Kbd binding={item.shortcut} /> : null}
            </li>
          ))
        )}
      </ul>
    </>
  );
}
