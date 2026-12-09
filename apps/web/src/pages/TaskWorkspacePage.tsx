import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CheckResult,
  DatasetSlug,
  QueryResult,
} from '@analyst-edu/shared';
import { CheckDiff } from '../components/CheckDiff';
import {
  DialectDatasetPicker,
  type SqlDialect,
} from '../components/DialectDatasetPicker';
import { ChartWorkspace } from '../components/ChartWorkspace';
import { ExcelWorkspace } from '../components/ExcelWorkspace';
import { KataListSidebar } from '../components/KataListSidebar';
import { KataStatusBadge } from '../components/KataStatusBadge';
import { Kbd } from '../components/Kbd';
import { useAriaKeyshortcuts } from '../hooks/useAriaKeyshortcuts';
import { Markdown } from '../components/Markdown';
import { PageTitle } from '../components/PageTitle';
import { PythonWorkspace } from '../components/PythonWorkspace';
import { nextTaskTarget } from '../components/NextTaskLink';
import { QuizPanel } from '../components/QuizPanel';
import { ResultsGrid } from '../components/ResultsGrid';
import { SchemaExplorer } from '../components/SchemaExplorer';
import { SqlEditor, type SqlEditorHandle } from '../components/SqlEditor';
import { Tabs } from '../components/Tabs';
import { WrittenFeedbackPanel } from '../components/WrittenFeedbackPanel';
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons';
import {
  useCommand,
  usePageScopes,
} from '../keyboard';
import { ApiError, api, type PublicTaskDetail } from '../lib/api';
import {
  kataStatusMap,
  resolveKataStatus,
} from '../lib/kata-status';

type LeftTab = 'prompt' | 'hints' | 'schema' | 'solutions';

export function TaskWorkspacePage() {
  const { taskId = '' } = useParams();
  const task = useQuery({
    queryKey: ['curriculum', 'tasks', taskId],
    queryFn: () => api.getTask(taskId),
    enabled: Boolean(taskId),
  });

  if (task.isLoading) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-slate-500">Loading task…</p>
      </main>
    );
  }

  if (task.isError || !task.data) {
    return (
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <p className="text-rose-700">
          {task.error instanceof ApiError
            ? task.error.message
            : 'Task not found.'}
        </p>
      </main>
    );
  }

  const title = <PageTitle title={task.data.title} />;

  if (task.data.check.mode === 'chart' && task.data.runtime !== 'python') {
    return (
      <>
        {title}
        <RuntimeShell task={task.data}>
          <ChartWorkspace task={task.data} />
        </RuntimeShell>
      </>
    );
  }
  if (task.data.runtime === 'python') {
    return (
      <>
        {title}
        <RuntimeShell task={task.data}>
          <PythonWorkspace task={task.data} />
        </RuntimeShell>
      </>
    );
  }
  if (task.data.runtime === 'excel') {
    return (
      <>
        {title}
        <RuntimeShell task={task.data}>
          <ExcelWorkspace task={task.data} />
        </RuntimeShell>
      </>
    );
  }

  return (
    <>
      {title}
      <TaskWorkspace key={task.data.id} task={task.data} />
    </>
  );
}

function preferredDialect(dialects: string[]): SqlDialect {
  if (dialects.includes('postgres')) return 'postgres';
  if (dialects.includes('clickhouse')) return 'clickhouse';
  if (dialects.includes('mysql')) return 'mysql';
  return 'postgres';
}

function RuntimeShell({
  task,
  children,
}: {
  task: PublicTaskDetail;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-6 sm:px-6 lg:flex-row">
      <section className="min-w-0 flex-1 space-y-4">
        <div>
          <p className="text-xs font-medium tracking-wide text-slate-500 uppercase">
            {task.trackSlug} · {task.skillSlug}
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">
            {task.title}
          </h1>
        </div>
        <Markdown>{task.prompt}</Markdown>
        {children}
        <WrittenFeedbackPanel taskId={task.id} />
      </section>
    </main>
  );
}

function TaskWorkspace({ task }: { task: PublicTaskDetail }) {
  usePageScopes(['workspace', 'list']);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const editorRef = useRef<SqlEditorHandle>(null);
  const runButtonRef = useRef<HTMLButtonElement>(null);
  const [leftTab, setLeftTab] = useState<LeftTab>('prompt');
  const [listOpen, setListOpen] = useState(false);
  const writable = task.sandboxMode === 'writable';
  const [sql, setSql] = useState(() =>
    writable
      ? `-- ${task.title}\n-- Writable practice: submit a full script (DDL/DML).\n-- The sandbox resets and re-seeds on every Run / Submit.\n`
      : `-- ${task.title}\nSELECT\n  *\nFROM\n  \nLIMIT 20;\n`,
  );
  const [dialect, setDialect] = useState<SqlDialect>(() =>
    preferredDialect(task.dialects),
  );
  const [result, setResult] = useState<QueryResult | null>(null);
  const [check, setCheck] = useState<
    (CheckResult & { explanation?: string; correct?: string[] }) | null
  >(null);
  const [xpAwarded, setXpAwarded] = useState(0);
  const [masteredSkill, setMasteredSkill] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const closeList = useCallback(() => setListOpen(false), []);
  const isQuiz = task.kind === 'quiz';
  const isMock = task.kind === 'mock';

  const me = useQuery({
    queryKey: ['auth', 'me'],
    queryFn: api.me,
    retry: false,
  });
  const loggedIn = Boolean(me.data);
  const dataset = (task.dataset ?? 'ecommerce') as DatasetSlug;

  const skill = useQuery({
    queryKey: ['curriculum', 'skills', task.skillSlug],
    queryFn: () => api.getSkill(task.skillSlug),
  });

  const progress = useQuery({
    queryKey: ['progress', 'me'],
    queryFn: api.progress,
    enabled: loggedIn,
    retry: false,
  });

  const solutions = useQuery({
    queryKey: ['progress', 'solutions', task.id],
    queryFn: () => api.communitySolutions(task.id),
    enabled: loggedIn && leftTab === 'solutions',
    retry: false,
  });

  const skillTasks = skill.data?.tasks ?? [];
  const currentIndex = skillTasks.findIndex((item) => item.id === task.id);
  const prevTask = currentIndex > 0 ? skillTasks[currentIndex - 1] : null;
  const nextTask =
    currentIndex >= 0 && currentIndex < skillTasks.length - 1
      ? skillTasks[currentIndex + 1]
      : null;
  const nextTarget = nextTaskTarget(nextTask);

  const statuses = useMemo(() => {
    const map = kataStatusMap(progress.data?.taskStatuses);
    if (check?.passed) {
      map.set(task.id, 'solved');
    } else if (check && !check.passed) {
      if (map.get(task.id) !== 'solved') {
        map.set(task.id, 'attempted');
      }
    }
    return map;
  }, [progress.data?.taskStatuses, check, task.id]);

  const currentStatus = resolveKataStatus(task.id, statuses);

  const skillSolvedCount = useMemo(
    () =>
      skillTasks.filter(
        (item) => resolveKataStatus(item.id, statuses) === 'solved',
      ).length,
    [skillTasks, statuses],
  );

  const runMutation = useMutation({
    mutationFn: () =>
      writable
        ? api.runQuery({
            dialect: 'postgres',
            sql,
            task_id: task.id,
            sandbox_mode: 'writable',
          })
        : api.runQuery({
            dialect,
            dataset,
            sql,
          }),
    onSuccess: (data) => {
      setResult(data);
      setRunError(null);
    },
    onError: (error) => {
      setRunError(error instanceof ApiError ? error.message : 'Run failed');
    },
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      api.submit({
        kind: 'sql',
        taskId: task.id,
        dialect,
        sql,
      }),
    onSuccess: (data) => {
      setCheck(data.check);
      setXpAwarded(data.xpAwarded);
      setMasteredSkill(data.masteredSkill);
      if (data.check.visible) {
        setResult(data.check.visible);
      }
      setRunError(null);
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
      void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
      if (data.check.passed) {
        setLeftTab('solutions');
      }
    },
    onError: (error) => {
      setRunError(
        error instanceof ApiError ? error.message : 'Submit failed',
      );
    },
  });

  const quizMutation = useMutation({
    mutationFn: (selected: string[]) =>
      api.submit({
        kind: 'quiz',
        taskId: task.id,
        selected,
      }),
    onSuccess: (data) => {
      setCheck(data.check);
      setXpAwarded(data.xpAwarded);
      setMasteredSkill(data.masteredSkill);
      setRunError(null);
      void queryClient.invalidateQueries({ queryKey: ['progress'] });
      void queryClient.invalidateQueries({ queryKey: ['auth', 'me'] });
    },
    onError: (error) => {
      setRunError(
        error instanceof ApiError ? error.message : 'Submit failed',
      );
    },
  });

  const startMock = useMutation({
    mutationFn: () => api.startMock(task.id),
    onSuccess: (attempt) => {
      void navigate(`/mocks/${attempt.id}`);
    },
    onError: (error) => {
      setRunError(
        error instanceof ApiError ? error.message : 'Could not start mock',
      );
    },
  });

  const canRun =
    !isQuiz && !isMock && !runMutation.isPending && Boolean(sql.trim());
  const canSubmit =
    !isQuiz &&
    !isMock &&
    !submitMutation.isPending &&
    Boolean(sql.trim()) &&
    loggedIn;

  useCommand('workspace.run', () => {
    if (canRun) runMutation.mutate();
  });
  useCommand(
    'workspace.submit',
    () => {
      if (canSubmit) submitMutation.mutate();
    },
    { enabled: loggedIn },
  );
  useCommand(
    'workspace.prev',
    () => {
      if (prevTask) void navigate(`/tasks/${prevTask.id}`);
    },
    { enabled: Boolean(prevTask) },
  );
  useCommand(
    'workspace.next',
    () => {
      if (nextTask) void navigate(`/tasks/${nextTask.id}`);
    },
    { enabled: Boolean(nextTask) },
  );
  useCommand('workspace.list', () => setListOpen(true));
  useCommand('workspace.tab.prompt', () => setLeftTab('prompt'));
  useCommand('workspace.tab.hints', () => setLeftTab('hints'));
  useCommand('workspace.tab.schema', () => setLeftTab('schema'));
  useCommand('workspace.tab.solutions', () => setLeftTab('solutions'));
  useCommand('workspace.focusEditor', () => editorRef.current?.focus());
  useCommand('workspace.exitEditor', () => runButtonRef.current?.focus());

  const runKeys = useAriaKeyshortcuts('workspace.run');
  const submitKeys = useAriaKeyshortcuts('workspace.submit');
  const listKeys = useAriaKeyshortcuts('workspace.list');

  const tabs = useMemo(
    () =>
      [
        { id: 'prompt' as const, label: 'Prompt' },
        { id: 'hints' as const, label: 'Hints' },
        { id: 'schema' as const, label: 'Schema' },
        { id: 'solutions' as const, label: 'Solutions' },
      ] as const,
    [],
  );

  const skillHref = `/learn/${task.trackSlug}/${task.skillSlug}`;
  const skillTitle = skill.data?.title ?? task.skillSlug;

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <KataListSidebar
        open={listOpen}
        onClose={closeList}
        skillTitle={skillTitle}
        skillHref={skillHref}
        tasks={skillTasks}
        currentTaskId={task.id}
        statuses={statuses}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-teal-700">
          <Link to={skillHref} className="hover:underline">
            {skillTitle}
          </Link>
          <span aria-hidden="true"> / </span>
          {task.id}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            onClick={() => setListOpen(true)}
            aria-keyshortcuts={listKeys}
          >
            Kata list
            {skillTasks.length
              ? ` · ${skillSolvedCount}/${skillTasks.length}`
              : ''}{' '}
            <Kbd commandId="workspace.list" className="ms-1" />
          </button>
          <Link
            to={prevTask ? `/tasks/${prevTask.id}` : '#'}
            aria-disabled={!prevTask}
            className={[
              'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium',
              prevTask
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                : 'pointer-events-none border-slate-200 text-slate-400',
            ].join(' ')}
            onClick={(event) => {
              if (!prevTask) event.preventDefault();
            }}
            title={prevTask ? prevTask.title : 'No previous kata'}
          >
            <ChevronLeftIcon className="h-4 w-4" />
            Prev
            <Kbd commandId="workspace.prev" />
          </Link>
          <Link
            to={nextTask ? `/tasks/${nextTask.id}` : '#'}
            aria-disabled={!nextTask}
            className={[
              'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium',
              nextTask
                ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                : 'pointer-events-none border-slate-200 text-slate-400',
            ].join(' ')}
            onClick={(event) => {
              if (!nextTask) event.preventDefault();
            }}
            title={nextTask ? nextTask.title : 'No next kata'}
          >
            Next
            <Kbd commandId="workspace.next" />
            <ChevronRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
              {task.title}
            </h1>
            <KataStatusBadge status={currentStatus} />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            Difficulty {task.difficulty}/5
            {writable
              ? ' · writable Postgres'
              : task.dataset
                ? ` · ${task.dataset}`
                : ` · ${task.kind}`}
            {currentIndex >= 0
              ? ` · ${currentIndex + 1} of ${skillTasks.length}`
              : ''}
          </p>
        </div>
        {!isQuiz && !isMock && !writable ? (
          <DialectDatasetPicker
            dialect={dialect}
            dataset={dataset}
            dialects={task.dialects}
            onDialectChange={setDialect}
            onDatasetChange={() => undefined}
            datasetLocked
          />
        ) : null}
        {writable ? (
          <span className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
            Writable practice
          </span>
        ) : null}
      </div>

      {isMock ? (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
          <Markdown>{task.prompt}</Markdown>
          <p className="mt-3 text-sm text-slate-600">
            Duration: {task.mock?.duration_min ?? 45} minutes ·{' '}
            {task.mock?.tasks.length ?? 0} questions
          </p>
          {runError ? (
            <p className="mt-3 text-sm text-rose-700" role="alert">
              {runError}
            </p>
          ) : null}
          <button
            type="button"
            className="mt-4 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            disabled={!loggedIn || startMock.isPending}
            onClick={() => startMock.mutate()}
          >
            {startMock.isPending ? 'Starting…' : 'Start timed mock'}
          </button>
          {!loggedIn ? (
            <p className="mt-3 text-sm">
              <Link to="/login" className="text-teal-700 hover:underline">
                Log in
              </Link>{' '}
              to start a mock interview.
            </p>
          ) : null}
        </section>
      ) : (
      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section className="flex min-h-0 flex-col rounded-xl border border-slate-200 bg-white/90">
          <Tabs<LeftTab>
            aria-label="Task panels"
            items={[...tabs]}
            value={leftTab}
            onChange={setLeftTab}
            className="flex min-h-0 flex-1 flex-col"
            panelClassName="flex-1 overflow-auto p-4 text-sm text-slate-700 outline-none"
          >
            {(tab) => (
              <>
                {tab === 'prompt' ? (
                  <div className="space-y-4">
                    <Markdown>{task.prompt}</Markdown>
                    {task.theoryRefs.length ? (
                      <p className="text-xs text-slate-500">
                        Theory: {task.theoryRefs.join(', ')}
                      </p>
                    ) : null}
                    {check?.passed && task.tags && task.tags.length > 0 ? (
                      <p className="flex flex-wrap gap-1.5">
                        {task.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                          >
                            {tag}
                          </span>
                        ))}
                      </p>
                    ) : null}
                  </div>
                ) : null}
                {tab === 'hints' ? (
                  <ul className="list-disc space-y-2 ps-5">
                    {task.hints.length === 0 ? (
                      <li>No hints for this kata.</li>
                    ) : (
                      task.hints.map((hint) => <li key={hint}>{hint}</li>)
                    )}
                  </ul>
                ) : null}
                {tab === 'schema' ? (
                  isQuiz ? (
                    <p>Quizzes do not use a sandbox schema.</p>
                  ) : writable ? (
                    <p>
                      Writable practice uses a private ephemeral Postgres schema.
                      It is reset and re-seeded on every Run or Submit. Create the
                      tables the prompt asks for — there is no shared catalog to
                      explore.
                    </p>
                  ) : (
                  <SchemaExplorer
                    dataset={dataset}
                    dialect={dialect}
                    onInsert={(snippet) =>
                      editorRef.current?.insertAtCursor(snippet)
                    }
                  />
                  )
                ) : null}
                {tab === 'solutions' ? (
                  <SolutionsPanel
                    loggedIn={loggedIn}
                    passed={Boolean(check?.passed)}
                    solutions={solutions.data}
                    loading={solutions.isLoading}
                    error={
                      solutions.error instanceof ApiError
                        ? solutions.error.message
                        : null
                    }
                  />
                ) : null}
              </>
            )}
          </Tabs>
        </section>

        <section className="flex min-h-0 flex-col gap-3">
          {isQuiz && task.quiz ? (
            <>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <QuizPanel
                  type={task.quiz.type}
                  options={task.quiz.options}
                  disabled={!loggedIn}
                  submitting={quizMutation.isPending}
                  explanation={check?.explanation}
                  correct={check?.correct}
                  passed={check ? check.passed : null}
                  nextTask={nextTarget}
                  onSubmit={(selected) => quizMutation.mutate(selected)}
                  onRetry={() => {
                    setCheck(null);
                    setXpAwarded(0);
                    setRunError(null);
                  }}
                />
              </div>
              {!loggedIn ? (
                <Link
                  to="/login"
                  className="text-sm text-teal-700 hover:underline"
                >
                  Log in to submit
                </Link>
              ) : null}
              {runError ? (
                <p className="text-sm text-rose-700" role="alert">
                  {runError}
                </p>
              ) : null}
              {check && (xpAwarded > 0 || masteredSkill) ? (
                <CheckDiff
                  check={check}
                  xpAwarded={xpAwarded}
                  masteredSkill={masteredSkill}
                />
              ) : null}
            </>
          ) : (
            <>
          <SqlEditor
            ref={editorRef}
            value={sql}
            onChange={setSql}
            dataset={dataset}
            path={`task-${task.id}.sql`}
            height="260px"
          />
          <div className="flex flex-wrap gap-2">
            <button
              ref={runButtonRef}
              type="button"
              className="inline-flex items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              disabled={!canRun}
              onClick={() => runMutation.mutate()}
              aria-keyshortcuts={runKeys}
            >
              {runMutation.isPending ? 'Running…' : 'Run'}
              <Kbd commandId="workspace.run" className="border-slate-600 bg-slate-800 text-slate-200" />
            </button>
            <button
              type="button"
              className="inline-flex items-center gap-2 rounded-md bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
              disabled={!canSubmit}
              onClick={() => submitMutation.mutate()}
              title={loggedIn ? undefined : 'Log in to submit'}
              aria-keyshortcuts={submitKeys}
            >
              {submitMutation.isPending ? 'Submitting…' : 'Submit'}
              <Kbd commandId="workspace.submit" className="border-teal-500 bg-teal-800 text-teal-100" />
            </button>
            {!loggedIn ? (
              <Link
                to="/login"
                className="self-center text-sm text-teal-700 hover:underline"
              >
                Log in to submit
              </Link>
            ) : null}
          </div>
          {runError ? (
            <p className="text-sm text-rose-700" role="alert">
              {runError}
            </p>
          ) : null}
          {check ? (
            <CheckDiff
              check={check}
              xpAwarded={xpAwarded}
              masteredSkill={masteredSkill}
              nextTask={nextTarget}
            />
          ) : null}
          <div className="rounded-xl border border-slate-200 bg-white/90 p-3">
            <p className="mb-2 text-sm font-semibold text-slate-800">Results</p>
            <ResultsGrid result={result} />
          </div>
            </>
          )}
        </section>
      </div>
      )}
    </main>
  );
}

function SolutionsPanel({
  loggedIn,
  passed,
  solutions,
  loading,
  error,
}: {
  loggedIn: boolean;
  passed: boolean;
  solutions:
    | { id: string; dialect: string; sql: string; displayName: string }[]
    | undefined;
  loading: boolean;
  error: string | null;
}) {
  if (!loggedIn) {
    return (
      <p>
        <Link to="/login" className="text-teal-700 hover:underline">
          Log in
        </Link>{' '}
        and solve the kata to unlock community solutions.
      </p>
    );
  }
  if (!passed) {
    return <p>Submit a passing solution to unlock community solutions.</p>;
  }
  if (loading) return <p>Loading solutions…</p>;
  if (error) return <p className="text-rose-700">{error}</p>;
  if (!solutions?.length) {
    return <p>No community solutions yet — yours may be the first.</p>;
  }
  return (
    <ul className="space-y-4">
      {solutions.map((solution) => (
        <li key={solution.id}>
          <p className="text-xs text-slate-500">
            {solution.displayName} · {solution.dialect}
          </p>
          <pre className="mt-1 overflow-auto rounded-md bg-slate-900 p-3 font-mono text-xs text-slate-100">
            {solution.sql}
          </pre>
        </li>
      ))}
    </ul>
  );
}
