export type CommandScope =
  | 'global'
  | 'workspace'
  | 'playground'
  | 'metrics'
  | 'cheatsheets'
  | 'list'
  | 'modal';

export type CommandGroup =
  | 'Navigation'
  | 'Editor'
  | 'Workspace'
  | 'Playground'
  | 'Metrics'
  | 'Cheat sheets'
  | 'Lists'
  | 'System';

export interface CommandDefinition {
  id: string;
  title: string;
  group: CommandGroup;
  scope: CommandScope;
  defaultBindings: string[];
  /** Fire even when focus is in an input / Monaco. */
  allowInEditable?: boolean;
  /** Also register inside Monaco via addAction. Requires single-chord bindings. */
  editor?: boolean;
  /** Hidden from help/palette (e.g. internal escape). */
  hidden?: boolean;
}

export const COMMANDS: CommandDefinition[] = [
  // System
  {
    id: 'system.help',
    title: 'Show keyboard shortcuts',
    group: 'System',
    scope: 'global',
    defaultBindings: ['?'],
  },
  {
    id: 'system.palette',
    title: 'Command palette',
    group: 'System',
    scope: 'global',
    defaultBindings: ['Mod+k'],
    allowInEditable: true,
    editor: true,
  },
  {
    id: 'system.dismiss',
    title: 'Close dialog / cancel',
    group: 'System',
    scope: 'modal',
    defaultBindings: ['Escape'],
    allowInEditable: true,
    hidden: true,
  },

  // Navigation (g sequences)
  {
    id: 'nav.dashboard',
    title: 'Go to dashboard',
    group: 'Navigation',
    scope: 'global',
    defaultBindings: ['g d'],
  },
  {
    id: 'nav.learn',
    title: 'Go to Learn SQL',
    group: 'Navigation',
    scope: 'global',
    defaultBindings: ['g l'],
  },
  {
    id: 'nav.metrics',
    title: 'Go to metrics',
    group: 'Navigation',
    scope: 'global',
    defaultBindings: ['g m'],
  },
  {
    id: 'nav.cheatsheets',
    title: 'Go to cheat sheets',
    group: 'Navigation',
    scope: 'global',
    defaultBindings: ['g c'],
  },
  {
    id: 'nav.playground',
    title: 'Go to playground',
    group: 'Navigation',
    scope: 'global',
    defaultBindings: ['g p'],
  },
  {
    id: 'nav.keyboard',
    title: 'Go to keyboard settings',
    group: 'Navigation',
    scope: 'global',
    defaultBindings: ['g s'],
  },

  // Workspace
  {
    id: 'workspace.run',
    title: 'Run query',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['Mod+Enter'],
    allowInEditable: true,
    editor: true,
  },
  {
    id: 'workspace.submit',
    title: 'Submit solution',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['Mod+Shift+Enter'],
    allowInEditable: true,
    editor: true,
  },
  {
    id: 'workspace.prev',
    title: 'Previous kata',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['['],
  },
  {
    id: 'workspace.next',
    title: 'Next kata',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: [']'],
  },
  {
    id: 'workspace.list',
    title: 'Open kata list',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['l'],
  },
  {
    id: 'workspace.tab.prompt',
    title: 'Show Prompt tab',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['1'],
  },
  {
    id: 'workspace.tab.hints',
    title: 'Show Hints tab',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['2'],
  },
  {
    id: 'workspace.tab.schema',
    title: 'Show Schema tab',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['3'],
  },
  {
    id: 'workspace.tab.solutions',
    title: 'Show Solutions tab',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['4'],
  },
  {
    id: 'workspace.focusEditor',
    title: 'Focus editor',
    group: 'Workspace',
    scope: 'workspace',
    defaultBindings: ['e'],
  },
  {
    id: 'workspace.exitEditor',
    title: 'Leave editor focus',
    group: 'Editor',
    scope: 'workspace',
    defaultBindings: ['Escape'],
    allowInEditable: true,
    editor: true,
    hidden: true,
  },

  // Playground
  {
    id: 'playground.run',
    title: 'Run query',
    group: 'Playground',
    scope: 'playground',
    defaultBindings: ['Mod+Enter'],
    allowInEditable: true,
    editor: true,
  },
  {
    id: 'playground.focusEditor',
    title: 'Focus editor',
    group: 'Playground',
    scope: 'playground',
    defaultBindings: ['e'],
  },

  // Metrics
  {
    id: 'metrics.focusSearch',
    title: 'Focus metrics search',
    group: 'Metrics',
    scope: 'metrics',
    defaultBindings: ['/'],
  },

  // Cheat sheets
  {
    id: 'cheatsheets.focusSearch',
    title: 'Focus cheat sheets search',
    group: 'Cheat sheets',
    scope: 'cheatsheets',
    defaultBindings: ['/'],
  },
];

export const COMMAND_BY_ID = Object.fromEntries(
  COMMANDS.map((command) => [command.id, command]),
) as Record<string, CommandDefinition>;

export const MONACO_BUILTINS = [
  { title: 'Trigger suggestions', binding: 'Ctrl+Space' },
  { title: 'Toggle line comment', binding: 'Mod+/' },
  { title: 'Toggle tab focus mode', binding: 'Ctrl+M' },
] as const;

export function commandsForScopes(
  scopes: Iterable<CommandScope>,
): CommandDefinition[] {
  const set = new Set(scopes);
  return COMMANDS.filter((command) => set.has(command.scope));
}
