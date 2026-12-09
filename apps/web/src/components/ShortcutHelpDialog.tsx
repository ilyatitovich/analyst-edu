import { useNavigate } from 'react-router';
import { Dialog } from './Dialog';
import { Kbd } from './Kbd';
import {
  COMMANDS,
  MONACO_BUILTINS,
  useKeyboard,
  type CommandGroup,
} from '../keyboard';

const GROUP_ORDER: CommandGroup[] = [
  'System',
  'Navigation',
  'Workspace',
  'Playground',
  'Notebook',
  'Metrics',
  'Editor',
  'Lists',
];

export function ShortcutHelpDialog() {
  const navigate = useNavigate();
  const { helpOpen, setHelpOpen, scopes, getBindings } = useKeyboard();

  const visible = COMMANDS.filter((command) => {
    if (command.hidden) return false;
    return scopes.has(command.scope) || command.scope === 'global';
  }).filter((command) => getBindings(command.id).length > 0);

  const byGroup = GROUP_ORDER.map((group) => ({
    group,
    commands: visible.filter((command) => command.group === group),
  })).filter((entry) => entry.commands.length > 0);

  return (
    <Dialog
      open={helpOpen}
      onClose={() => setHelpOpen(false)}
      title="Keyboard shortcuts"
      className="w-[min(32rem,calc(100vw-2rem))]"
    >
      <div className="border-b border-slate-200 px-4 py-3">
        <h2 className="text-lg font-semibold text-slate-900">
          Keyboard shortcuts
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Press{' '}
          <Kbd commandId="system.help" /> to toggle this help. Customize in{' '}
          <button
            type="button"
            className="font-medium text-teal-700 hover:underline"
            onClick={() => {
              setHelpOpen(false);
              queueMicrotask(() => {
                void navigate('/settings/keyboard');
              });
            }}
          >
            settings
          </button>
          .
        </p>
      </div>
      <div className="max-h-[min(70vh,28rem)] overflow-y-auto px-4 py-3">
        {byGroup.map(({ group, commands }) => (
          <section key={group} className="mb-4">
            <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {group}
            </h3>
            <ul className="space-y-1.5">
              {commands.map((command) => (
                <li
                  key={command.id}
                  className="flex items-center justify-between gap-3 text-sm"
                >
                  <span className="text-slate-800">{command.title}</span>
                  <span className="flex flex-wrap justify-end gap-1">
                    {getBindings(command.id).map((binding) => (
                      <Kbd key={binding} binding={binding} />
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="mb-2">
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
            Monaco editor
          </h3>
          <ul className="space-y-1.5">
            {MONACO_BUILTINS.map((item) => (
              <li
                key={item.title}
                className="flex items-center justify-between gap-3 text-sm"
              >
                <span className="text-slate-800">{item.title}</span>
                <Kbd binding={item.binding} />
              </li>
            ))}
          </ul>
        </section>
      </div>
      <div className="flex justify-end border-t border-slate-200 px-4 py-3">
        <button
          type="button"
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
          onClick={() => setHelpOpen(false)}
        >
          Close
        </button>
      </div>
    </Dialog>
  );
}
