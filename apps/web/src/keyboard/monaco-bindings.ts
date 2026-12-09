import type { editor as MonacoEditor } from 'monaco-editor';
import { COMMAND_BY_ID } from './commands';
import { resolveBindings } from './bindings-store';
import {
  detectPlatform,
  parseBinding,
  toMonacoKeybinding,
  type Platform,
} from './keys';

type Monaco = typeof import('monaco-editor');

export interface MonacoBindingsHost {
  runCommand: (id: string) => boolean;
  getHandlers: () => Map<string, { enabled: boolean }>;
}

/**
 * Register editor:true catalog commands as Monaco actions.
 * Returns a dispose function.
 */
export function registerMonacoBindings(
  editorInstance: MonacoEditor.IStandaloneCodeEditor,
  monaco: Monaco,
  host: MonacoBindingsHost,
  platform: Platform = detectPlatform(),
): () => void {
  const disposables: { dispose: () => void }[] = [];

  const editorCommands = Object.values(COMMAND_BY_ID).filter(
    (command) => command.editor,
  );

  for (const command of editorCommands) {
    const bindings = resolveBindings(command.id);
    if (!bindings.length) continue;

    let keybinding: number | undefined;
    for (const bindingStr of bindings) {
      try {
        const parsed = parseBinding(bindingStr);
        const kb = toMonacoKeybinding(
          parsed,
          monaco as unknown as {
            KeyMod: {
              CtrlCmd: number;
              Shift: number;
              Alt: number;
              WinCtrl: number;
            };
            KeyCode: Record<string, number | string>;
          },
          platform,
        );
        if (kb != null) {
          keybinding = kb;
          break;
        }
      } catch {
        // skip invalid
      }
    }

    const precondition =
      command.id === 'workspace.exitEditor' ||
      command.id === 'notebook.exitEdit'
        ? '!suggestWidgetVisible && !findWidgetVisible && !inSnippetMode'
        : undefined;

    const disposable = editorInstance.addAction({
      id: `analyst-edu.${command.id}`,
      label: command.title,
      keybindings: keybinding != null ? [keybinding] : undefined,
      precondition,
      run: () => {
        const handlers = host.getHandlers();
        const reg = handlers.get(command.id);
        if (reg && !reg.enabled) return;
        host.runCommand(command.id);
      },
    });
    disposables.push(disposable);
  }

  return () => {
    for (const disposable of disposables) {
      disposable.dispose();
    }
  };
}
