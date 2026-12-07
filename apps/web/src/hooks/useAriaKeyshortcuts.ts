import { useKeyboard } from '../keyboard';
import { formatBinding } from '../keyboard/keys';

/** Space-separated aria-keyshortcuts value for a command. */
export function useAriaKeyshortcuts(commandId: string): string | undefined {
  const { getBindings, platform } = useKeyboard();
  const bindings = getBindings(commandId);
  if (!bindings.length) return undefined;
  try {
    return bindings
      .map((binding) =>
        formatBinding(binding, platform)
          .replace(/⌘/g, 'Meta+')
          .replace(/⌃/g, 'Control+')
          .replace(/⌥/g, 'Alt+')
          .replace(/⇧/g, 'Shift+')
          .replace(/Ctrl\+/g, 'Control+'),
      )
      .join(' ');
  } catch {
    return bindings.join(' ');
  }
}
