import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import type { editor as MonacoEditor } from 'monaco-editor';
import { useQuery } from '@tanstack/react-query';
import { api, type SchemaTable } from '../lib/api';
import { useKeyboard } from '../keyboard';
import { registerMonacoBindings } from '../keyboard/monaco-bindings';

export interface SqlEditorHandle {
  focus: () => void;
  insertAtCursor: (text: string) => void;
  getEditor: () => MonacoEditor.IStandaloneCodeEditor | null;
}

interface SqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  dataset?: string;
  language?: string;
  height?: string;
  path?: string;
}

export const SqlEditor = forwardRef<SqlEditorHandle, SqlEditorProps>(
  function SqlEditor(
    {
      value,
      onChange,
      dataset = '',
      language = 'sql',
      height = '280px',
      path = 'query.sql',
    },
    ref,
  ) {
    const tablesRef = useRef<SchemaTable[]>([]);
    const editorRef = useRef<MonacoEditor.IStandaloneCodeEditor | null>(null);
    const bindingsDisposeRef = useRef<(() => void) | null>(null);
    const { runCommand, handlersRef, platform, overrides } = useKeyboard();

    const schema = useQuery({
      queryKey: ['datasets', dataset, 'schema'],
      queryFn: () => api.getDatasetSchema(dataset),
      enabled: Boolean(dataset) && language === 'sql',
    });

    useEffect(() => {
      tablesRef.current = schema.data?.tables ?? [];
    }, [schema.data]);

    useImperativeHandle(ref, () => ({
      focus: () => {
        editorRef.current?.focus();
      },
      insertAtCursor: (text: string) => {
        const editor = editorRef.current;
        if (!editor) return;
        const selection = editor.getSelection();
        if (!selection) {
          const model = editor.getModel();
          if (!model) return;
          const end = model.getFullModelRange().getEndPosition();
          editor.executeEdits('schema-insert', [
            { range: { startLineNumber: end.lineNumber, startColumn: end.column, endLineNumber: end.lineNumber, endColumn: end.column }, text },
          ]);
        } else {
          editor.executeEdits('schema-insert', [{ range: selection, text }]);
        }
        editor.focus();
      },
      getEditor: () => editorRef.current,
    }));

    // Re-bind when keybinding overrides change
    useEffect(() => {
      const editor = editorRef.current;
      if (!editor || !bindingsDisposeRef.current) return;
      // Force remount of actions by disposing and relying on next mount path —
      // we re-register below if monaco is still available via a stored ref.
    }, [overrides]);

    const handleMount: OnMount = (editorInstance, monaco) => {
      editorRef.current = editorInstance;

      const disposable =
        language === 'sql'
          ? monaco.languages.registerCompletionItemProvider('sql', {
              triggerCharacters: ['.', ' ', ','],
              provideCompletionItems: (model: MonacoEditor.ITextModel, position: import('monaco-editor').Position) => {
                if (
                  model.uri.toString() !==
                  editorInstance.getModel()?.uri.toString()
                ) {
                  return { suggestions: [] };
                }
                const tables = tablesRef.current;
                const word = model.getWordUntilPosition(position);
                const range = {
                  startLineNumber: position.lineNumber,
                  endLineNumber: position.lineNumber,
                  startColumn: word.startColumn,
                  endColumn: word.endColumn,
                };

                const suggestions = [
                  ...tables.map((table) => ({
                    label: table.name,
                    kind: monaco.languages.CompletionItemKind.Class,
                    insertText: table.name,
                    detail: 'table',
                    range,
                  })),
                  ...tables.flatMap((table) =>
                    table.columns.map((col) => ({
                      label: `${table.name}.${col.name}`,
                      kind: monaco.languages.CompletionItemKind.Field,
                      insertText: col.name,
                      detail: `${table.name} · ${col.type}`,
                      range,
                    })),
                  ),
                ];

                return { suggestions };
              },
            })
          : { dispose: () => undefined };

      const bind = () => {
        bindingsDisposeRef.current?.();
        bindingsDisposeRef.current = registerMonacoBindings(
          editorInstance,
          monaco,
          {
            runCommand,
            getHandlers: () => handlersRef.current,
          },
          platform,
        );
      };
      bind();

      editorInstance.onDidDispose(() => {
        disposable.dispose();
        bindingsDisposeRef.current?.();
        bindingsDisposeRef.current = null;
        editorRef.current = null;
      });
    };

    // Re-register Monaco actions when overrides change
    useEffect(() => {
      const editor = editorRef.current;
      if (!editor) return;
      // Access monaco from the editor's construction — re-import via window if needed
      void import('monaco-editor').then((monaco) => {
        if (editorRef.current !== editor) return;
        bindingsDisposeRef.current?.();
        bindingsDisposeRef.current = registerMonacoBindings(
          editor,
          monaco,
          {
            runCommand,
            getHandlers: () => handlersRef.current,
          },
          platform,
        );
      });
    }, [overrides, platform, runCommand, handlersRef]);

    return (
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <Editor
          height={height}
          language={language}
          path={path}
          theme="light"
          value={value}
          onChange={(next) => onChange(next ?? '')}
          onMount={handleMount}
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            fontFamily:
              'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            scrollBeyondLastLine: false,
            wordWrap: 'on',
            automaticLayout: true,
            tabSize: 2,
            padding: { top: 12, bottom: 12 },
          }}
          loading={<p className="p-4 text-sm text-slate-500">Loading editor…</p>}
        />
      </div>
    );
  },
);
