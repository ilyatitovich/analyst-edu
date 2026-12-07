import { useEffect, useRef } from 'react';
import Editor, { type OnMount } from '@monaco-editor/react';
import { useQuery } from '@tanstack/react-query';
import { api, type SchemaTable } from '../lib/api';

interface SqlEditorProps {
  value: string;
  onChange: (value: string) => void;
  dataset: string;
  height?: string;
  path?: string;
}

export function SqlEditor({
  value,
  onChange,
  dataset,
  height = '280px',
  path = 'query.sql',
}: SqlEditorProps) {
  const tablesRef = useRef<SchemaTable[]>([]);
  const schema = useQuery({
    queryKey: ['datasets', dataset, 'schema'],
    queryFn: () => api.getDatasetSchema(dataset),
  });

  useEffect(() => {
    tablesRef.current = schema.data?.tables ?? [];
  }, [schema.data]);

  const handleMount: OnMount = (editorInstance, monaco) => {
    const disposable = monaco.languages.registerCompletionItemProvider('sql', {
      triggerCharacters: ['.', ' ', ','],
      provideCompletionItems: (model, position) => {
        if (model.uri.toString() !== editorInstance.getModel()?.uri.toString()) {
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
    });

    editorInstance.onDidDispose(() => disposable.dispose());
  };

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <Editor
        height={height}
        language="sql"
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
}
