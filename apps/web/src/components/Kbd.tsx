import { useKeyboard } from '../keyboard';
import { formatBinding } from '../keyboard/keys';

interface KbdProps {
  /** Command id — looks up the first resolved binding. */
  commandId?: string;
  /** Or pass a raw binding string. */
  binding?: string;
  className?: string;
}

export function Kbd({ commandId, binding, className = '' }: KbdProps) {
  const { platform, getBindings } = useKeyboard();
  const resolved =
    binding ??
    (commandId ? getBindings(commandId)[0] : undefined);
  if (!resolved) return null;

  let label: string;
  try {
    label = formatBinding(resolved, platform);
  } catch {
    label = resolved;
  }

  return (
    <kbd
      className={[
        'inline-flex items-center rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600',
        className,
      ].join(' ')}
    >
      {label}
    </kbd>
  );
}
