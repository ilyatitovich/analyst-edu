import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';
import { useNavigate } from 'react-router';
import {
  attachStorageListener,
  getSnapshot,
  resolveBindings,
  subscribe,
  type BindingOverrides,
} from './bindings-store';
import {
  COMMAND_BY_ID,
  type CommandDefinition,
  type CommandScope,
} from './commands';
import { isEditableTarget, isMonacoTarget } from './editable';
import {
  ChordSequenceBuffer,
  bindingMatches,
  bindingPrefixMatch,
  detectPlatform,
  eventToChord,
  formatBinding,
  parseBinding,
  type Platform,
} from './keys';

type CommandHandler = () => void;

interface RegisteredHandler {
  id: string;
  handler: CommandHandler;
  enabled: boolean;
}

interface KeyboardLayer {
  id: string;
  onDismiss?: () => void;
}

interface KeyboardContextValue {
  platform: Platform;
  overrides: BindingOverrides;
  scopes: Set<CommandScope>;
  setScopes: (scopes: Iterable<CommandScope>) => void;
  registerHandler: (
    id: string,
    handler: CommandHandler,
    enabled: boolean,
  ) => () => void;
  pushLayer: (layer: KeyboardLayer) => void;
  popLayer: (id: string) => void;
  helpOpen: boolean;
  setHelpOpen: (open: boolean) => void;
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean) => void;
  runCommand: (id: string) => boolean;
  getBindings: (id: string) => string[];
  formatShortcut: (id: string) => string | null;
  /** Ref map of handlers for Monaco bridge. */
  handlersRef: React.MutableRefObject<Map<string, RegisteredHandler>>;
}

const KeyboardContext = createContext<KeyboardContextValue | null>(null);

let layerSeq = 0;

export function KeyboardProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const platform = useMemo(() => detectPlatform(), []);
  const overrides = useSyncExternalStore(subscribe, getSnapshot, () => ({}));
  const handlersRef = useRef(new Map<string, RegisteredHandler>());
  const layersRef = useRef<KeyboardLayer[]>([]);
  const [, bumpLayers] = useState(0);
  const [scopes, setScopesState] = useState<Set<CommandScope>>(
    () => new Set<CommandScope>(['global']),
  );
  const [helpOpen, setHelpOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const bufferRef = useRef(new ChordSequenceBuffer());

  useEffect(() => attachStorageListener(), []);

  const setScopes = useCallback((next: Iterable<CommandScope>) => {
    setScopesState(new Set(['global', ...next]));
  }, []);

  const registerHandler = useCallback(
    (id: string, handler: CommandHandler, enabled: boolean) => {
      handlersRef.current.set(id, { id, handler, enabled });
      return () => {
        const current = handlersRef.current.get(id);
        if (current?.handler === handler) {
          handlersRef.current.delete(id);
        }
      };
    },
    [],
  );

  const pushLayer = useCallback((layer: KeyboardLayer) => {
    layersRef.current = [...layersRef.current, layer];
    bumpLayers((n) => n + 1);
  }, []);

  const popLayer = useCallback((id: string) => {
    layersRef.current = layersRef.current.filter((layer) => layer.id !== id);
    bumpLayers((n) => n + 1);
  }, []);

  const runCommand = useCallback((id: string): boolean => {
    const registered = handlersRef.current.get(id);
    if (!registered?.enabled) return false;
    registered.handler();
    return true;
  }, []);

  const getBindings = useCallback(
    (id: string) => resolveBindings(id, overrides),
    [overrides],
  );

  const formatShortcut = useCallback(
    (id: string) => {
      const bindings = resolveBindings(id, overrides);
      if (!bindings.length) return null;
      return formatBinding(bindings[0]!, platform);
    },
    [overrides, platform],
  );

  // Built-in global navigation handlers
  useEffect(() => {
    const unsubs = [
      registerHandler('nav.dashboard', () => navigate('/'), true),
      registerHandler('nav.learn', () => navigate('/learn/sql'), true),
      registerHandler('nav.metrics', () => navigate('/metrics'), true),
      registerHandler('nav.cheatsheets', () => navigate('/cheatsheets'), true),
      registerHandler('nav.playground', () => navigate('/playground'), true),
      registerHandler(
        'nav.keyboard',
        () => navigate('/settings/keyboard'),
        true,
      ),
      registerHandler('system.help', () => setHelpOpen(true), true),
      registerHandler('system.palette', () => setPaletteOpen(true), true),
      registerHandler(
        'system.dismiss',
        () => {
          const layers = layersRef.current;
          const top = layers[layers.length - 1];
          if (top?.onDismiss) {
            top.onDismiss();
          }
        },
        true,
      ),
    ];
    return () => {
      for (const unsub of unsubs) unsub();
    };
  }, [navigate, registerHandler]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const chord = eventToChord(event);
      if (!chord) return;

      const editable =
        isEditableTarget(event.target) || isMonacoTarget(event.target);
      const layers = layersRef.current;
      const topLayer = layers[layers.length - 1];

      // Escape: dismiss top layer first
      if (chord.key === 'Escape' && topLayer?.onDismiss) {
        const dismissBindings = resolveBindings('system.dismiss', overrides);
        const matchesDismiss = dismissBindings.some((binding) => {
          try {
            return bindingMatches(parseBinding(binding), [chord], platform);
          } catch {
            return false;
          }
        });
        if (matchesDismiss) {
          event.preventDefault();
          event.stopPropagation();
          bufferRef.current.clear();
          topLayer.onDismiss();
          return;
        }
      }

      const activeScopes = new Set(scopes);
      if (topLayer) {
        activeScopes.add('modal');
      }

      const candidates = [...handlersRef.current.values()].filter((reg) => {
        if (!reg.enabled) return false;
        const def = COMMAND_BY_ID[reg.id];
        if (!def) return false;
        // Modal-scoped commands only while a layer is open
        if (def.scope === 'modal') {
          return Boolean(topLayer);
        }
        if (!activeScopes.has(def.scope)) return false;
        // Page/global commands are blocked under a modal layer
        if (topLayer) return false;
        if (editable && !def.allowInEditable) return false;
        return true;
      });

      // When modal is open, only system.dismiss (already handled) and nothing else from page
      const buffer = bufferRef.current;
      const pending = buffer.peek();
      const chordsSoFar = [...pending, chord];

      let matched: CommandDefinition | null = null;
      let isPrefix = false;

      for (const reg of candidates) {
        const def = COMMAND_BY_ID[reg.id]!;
        for (const bindingStr of resolveBindings(def.id, overrides)) {
          let binding;
          try {
            binding = parseBinding(bindingStr);
          } catch {
            continue;
          }
          if (bindingMatches(binding, chordsSoFar, platform)) {
            matched = def;
            break;
          }
          if (bindingPrefixMatch(binding, chordsSoFar, platform)) {
            isPrefix = true;
          }
        }
        if (matched) break;
      }

      if (matched) {
        event.preventDefault();
        event.stopPropagation();
        buffer.clear();
        const reg = handlersRef.current.get(matched.id);
        reg?.handler();
        return;
      }

      if (isPrefix) {
        event.preventDefault();
        buffer.push(chord);
        return;
      }

      // No match — if we had a pending sequence, clear and try single chord
      if (pending.length > 0) {
        buffer.clear();
        for (const reg of candidates) {
          const def = COMMAND_BY_ID[reg.id]!;
          for (const bindingStr of resolveBindings(def.id, overrides)) {
            let binding;
            try {
              binding = parseBinding(bindingStr);
            } catch {
              continue;
            }
            if (bindingMatches(binding, [chord], platform)) {
              event.preventDefault();
              handlersRef.current.get(def.id)?.handler();
              return;
            }
            if (bindingPrefixMatch(binding, [chord], platform)) {
              event.preventDefault();
              buffer.push(chord);
              return;
            }
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [overrides, platform, scopes]);

  const value = useMemo<KeyboardContextValue>(
    () => ({
      platform,
      overrides,
      scopes,
      setScopes,
      registerHandler,
      pushLayer,
      popLayer,
      helpOpen,
      setHelpOpen,
      paletteOpen,
      setPaletteOpen,
      runCommand,
      getBindings,
      formatShortcut,
      handlersRef,
    }),
    [
      platform,
      overrides,
      scopes,
      setScopes,
      registerHandler,
      pushLayer,
      popLayer,
      helpOpen,
      paletteOpen,
      runCommand,
      getBindings,
      formatShortcut,
    ],
  );

  return (
    <KeyboardContext.Provider value={value}>{children}</KeyboardContext.Provider>
  );
}

export function useKeyboard(): KeyboardContextValue {
  const ctx = useContext(KeyboardContext);
  if (!ctx) {
    throw new Error('useKeyboard must be used within KeyboardProvider');
  }
  return ctx;
}

export function useCommand(
  id: string,
  handler: CommandHandler,
  options: { enabled?: boolean } = {},
): void {
  const { registerHandler } = useKeyboard();
  const enabled = options.enabled ?? true;
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);

  useEffect(() => {
    return registerHandler(id, () => handlerRef.current(), enabled);
  }, [id, enabled, registerHandler]);
}

export function useKeyboardLayer(
  open: boolean,
  onDismiss: () => void,
): void {
  const { pushLayer, popLayer } = useKeyboard();
  const idRef = useRef(`layer-${++layerSeq}`);
  const onDismissRef = useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!open) return;
    const id = idRef.current;
    pushLayer({
      id,
      onDismiss: () => onDismissRef.current(),
    });
    return () => popLayer(id);
  }, [open, pushLayer, popLayer]);
}

export function useShortcutLabel(id: string): string | null {
  const { formatShortcut } = useKeyboard();
  return formatShortcut(id);
}

export function usePageScopes(scopes: CommandScope[]): void {
  const { setScopes } = useKeyboard();
  const key = scopes.slice().sort().join(',');
  useEffect(() => {
    setScopes(scopes);
    return () => setScopes([]);
  }, [key, setScopes]); // eslint-disable-line react-hooks/exhaustive-deps -- key captures scopes
}
