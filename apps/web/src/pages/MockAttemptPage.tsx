import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CheckResult, DatasetSlug, QueryResult } from '@analyst-edu/shared';
import { ChartWorkspace } from '../components/ChartWorkspace';
import { CheckDiff } from '../components/CheckDiff';
import { DialectDatasetPicker } from '../components/DialectDatasetPicker';
import { PythonWorkspace } from '../components/PythonWorkspace';
import { QuizPanel } from '../components/QuizPanel';
import { ResultsGrid } from '../components/ResultsGrid';
import { SqlEditor } from '../components/SqlEditor';
import { PageTitle } from '../components/PageTitle';
import { WrittenFeedbackPanel } from '../components/WrittenFeedbackPanel';
import { ApiError, api } from '../lib/api';

function formatRemaining(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function MockAttemptPage() {
  const { attemptId = '' } = useParams();
  const queryClient = useQueryClient();
  const [stepIndex, setStepIndex] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const attempt = useQuery({
    queryKey: ['mocks', 'attempts', attemptId],
    queryFn: () => api.getMockAttempt(attemptId),
    enabled: Boolean(attemptId),
    refetchInterval: (query) =>
      query.state.data?.finishedAt ? false : 15_000,
  });

  useEffect(() => {
    if (attempt.data?.finishedAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [attempt.data?.finishedAt]);

  const finish = useMutation({
    mutationFn: () => api.finishMockAttempt(attemptId),
    onSuccess: (data) => {
      void queryClient.setQueryData(['mocks', 'attempts', attemptId], data);
      void queryClient.invalidateQueries({ queryKey: ['progress', 'me'] });
    },
  });

  useEffect(() => {
    if (!attempt.data || attempt.data.finishedAt) return;
    if (new Date(attempt.data.deadline).getTime() <= Date.now()) {
      finish.mutate();
    }
  }, [attempt.data, finish, now]);

  if (attempt.isLoading) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-slate-500">Loading mock attempt…</p>
      </main>
    );
  }

  if (attempt.isError || !attempt.data) {
    return (
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <p className="text-rose-700">
          {attempt.error instanceof ApiError
            ? attempt.error.message
            : 'Mock attempt not found.'}
        </p>
      </main>
    );
  }

  const data = attempt.data;
  const remainingMs = new Date(data.deadline).getTime() - now;
  const step = data.steps[stepIndex];

  if (data.finishedAt) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <PageTitle title={data.title} />
        <h1 className="text-3xl font-semibold text-slate-900">
          Mock complete: {data.title}
        </h1>
        <p className="mt-2 text-slate-600">
          Score:{' '}
          <span className="font-semibold text-teal-800">
            {Math.round((data.score ?? 0) * 100)}%
          </span>
        </p>
        <ul className="mt-6 space-y-3">
          {(data.results ?? []).map((result) => (
            <li
              key={result.taskId}
              className="rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="flex items-center justify-between gap-3">
                <Link
                  to={`/tasks/${result.taskId}`}
                  className="font-medium text-teal-800 hover:underline"
                >
                  {result.taskId}
                </Link>
                <span
                  className={
                    result.passed ? 'text-emerald-700' : 'text-rose-700'
                  }
                >
                  {result.passed ? 'Passed' : 'Missed'}
                </span>
              </div>
              {result.tags.length > 0 ? (
                <p className="mt-2 flex flex-wrap gap-1.5">
                  {result.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                    >
                      {tag}
                    </span>
                  ))}
                </p>
              ) : null}
            </li>
          ))}
        </ul>
        <p className="mt-8">
          <Link to="/learn/sql-interview" className="text-teal-700 hover:underline">
            Back to SQL Interview
          </Link>
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <PageTitle title={data.title} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-teal-700">
            <Link to="/learn/sql-interview/iv-mock" className="hover:underline">
              Mock interviews
            </Link>
          </p>
          <h1 className="text-2xl font-semibold text-slate-900">{data.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`rounded-lg px-3 py-1.5 font-mono text-sm ${
              remainingMs < 60_000
                ? 'bg-rose-100 text-rose-800'
                : 'bg-slate-100 text-slate-800'
            }`}
          >
            {formatRemaining(remainingMs)}
          </span>
          <button
            type="button"
            onClick={() => finish.mutate()}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            Finish now
          </button>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {data.steps.map((s, index) => (
          <button
            key={s.slug}
            type="button"
            onClick={() => setStepIndex(index)}
            className={`rounded-full px-3 py-1 text-xs font-medium ${
              index === stepIndex
                ? 'bg-teal-700 text-white'
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            Q{index + 1}
          </button>
        ))}
      </div>

      {step ? (
        <MockStep
          key={step.sourceTask}
          sourceTaskId={step.sourceTask}
          attemptId={data.id}
          onSubmitted={() =>
            void queryClient.invalidateQueries({
              queryKey: ['mocks', 'attempts', attemptId],
            })
          }
        />
      ) : null}

      <div className="mt-4 flex justify-between">
        <button
          type="button"
          disabled={stepIndex === 0}
          onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Previous
        </button>
        <button
          type="button"
          disabled={stepIndex >= data.steps.length - 1}
          onClick={() =>
            setStepIndex((i) => Math.min(data.steps.length - 1, i + 1))
          }
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </main>
  );
}

function MockStep({
  sourceTaskId,
  attemptId,
  onSubmitted,
}: {
  sourceTaskId: string;
  attemptId: string;
  onSubmitted: () => void;
}) {
  const task = useQuery({
    queryKey: ['curriculum', 'tasks', sourceTaskId],
    queryFn: () => api.getTask(sourceTaskId),
  });
  const [sql, setSql] = useState('SELECT\n  *\nFROM\n  \nLIMIT 20;\n');
  const [dialect, setDialect] = useState<'postgres' | 'clickhouse' | 'mysql'>(
    'postgres',
  );
  const [result, setResult] = useState<QueryResult | null>(null);
  const [check, setCheck] = useState<
    (CheckResult & { explanation?: string; correct?: string[] }) | null
  >(null);
  const [error, setError] = useState<string | null>(null);

  const submitSql = useMutation({
    mutationFn: () =>
      api.submit({
        kind: 'sql',
        taskId: sourceTaskId,
        dialect,
        sql,
        attemptId,
      }),
    onSuccess: (res) => {
      setCheck(res.check);
      setError(null);
      onSubmitted();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Submit failed');
    },
  });

  const submitQuiz = useMutation({
    mutationFn: (selected: string[]) =>
      api.submit({
        kind: 'quiz',
        taskId: sourceTaskId,
        selected,
        attemptId,
      }),
    onSuccess: (res) => {
      setCheck(res.check);
      setError(null);
      onSubmitted();
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Submit failed');
    },
  });

  const run = useMutation({
    mutationFn: () =>
      api.runQuery({
        dialect,
        dataset: task.data!.dataset as DatasetSlug,
        sql,
      }),
    onSuccess: (res) => {
      setResult(res);
      setError(null);
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Run failed');
    },
  });

  useEffect(() => {
    if (!task.data) return;
    if (task.data.dialects.includes('postgres')) setDialect('postgres');
    else if (task.data.dialects.includes('clickhouse')) setDialect('clickhouse');
  }, [task.data]);

  if (task.isLoading) {
    return <p className="mt-6 text-slate-500">Loading question…</p>;
  }
  if (task.isError || !task.data) {
    return (
      <p className="mt-6 text-rose-700">
        {task.error instanceof ApiError ? task.error.message : 'Task missing'}
      </p>
    );
  }

  const data = task.data;
  const isQuiz = data.kind === 'quiz';
  const isPython =
    data.runtime === 'python' ||
    data.check.mode === 'function' ||
    (data.check.mode === 'chart' && data.runtime === 'python');
  const isChart =
    data.check.mode === 'chart' && data.runtime !== 'python';
  const isWritten = data.check.mode === 'rubric' && data.kind === 'project';

  if (isPython) {
    return (
      <section className="mt-6 space-y-4">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">{data.title}</h2>
          <pre className="mt-3 whitespace-pre-wrap font-sans text-sm text-slate-700">
            {data.prompt}
          </pre>
        </article>
        <PythonWorkspace task={data} attemptId={attemptId} />
      </section>
    );
  }

  if (isChart) {
    return (
      <section className="mt-6 space-y-4">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">{data.title}</h2>
          <pre className="mt-3 whitespace-pre-wrap font-sans text-sm text-slate-700">
            {data.prompt}
          </pre>
        </article>
        <ChartWorkspace task={data} attemptId={attemptId} />
      </section>
    );
  }

  if (isWritten) {
    return (
      <section className="mt-6 space-y-4">
        <article className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-slate-900">{data.title}</h2>
          <pre className="mt-3 whitespace-pre-wrap font-sans text-sm text-slate-700">
            {data.prompt}
          </pre>
        </article>
        <WrittenFeedbackPanel taskId={data.id} />
      </section>
    );
  }

  return (
    <section className="mt-6 grid gap-6 lg:grid-cols-2">
      <article className="rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-slate-900">{data.title}</h2>
        <div className="prose prose-sm mt-3 max-w-none text-slate-700">
          <pre className="whitespace-pre-wrap font-sans text-sm">{data.prompt}</pre>
        </div>
        {isQuiz && data.quiz ? (
          <div className="mt-4">
            <QuizPanel
              type={data.quiz.type}
              options={data.quiz.options}
              submitting={submitQuiz.isPending}
              explanation={check?.explanation}
              correct={check?.correct}
              passed={check ? check.passed : null}
              onSubmit={(selected) => submitQuiz.mutate(selected)}
            />
          </div>
        ) : null}
      </article>

      {!isQuiz ? (
        <div className="space-y-3">
          <DialectDatasetPicker
            dialect={dialect}
            dataset={(data.dataset ?? 'interview') as DatasetSlug}
            onDialectChange={setDialect}
            onDatasetChange={() => undefined}
            datasetLocked
            dialects={data.dialects.filter(
              (d): d is 'postgres' | 'clickhouse' | 'mysql' =>
                d === 'postgres' || d === 'clickhouse' || d === 'mysql',
            )}
            datasets={
              data.dataset
                ? [{ value: data.dataset as DatasetSlug, label: data.dataset }]
                : undefined
            }
          />
          <SqlEditor
            value={sql}
            onChange={setSql}
            dataset={(data.dataset ?? 'interview') as DatasetSlug}
          />
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              onClick={() => run.mutate()}
              disabled={!data.dataset || run.isPending}
            >
              Run
            </button>
            <button
              type="button"
              className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm text-white"
              onClick={() => submitSql.mutate()}
              disabled={submitSql.isPending}
            >
              Submit
            </button>
          </div>
          {error ? <p className="text-sm text-rose-700">{error}</p> : null}
          {check ? <CheckDiff check={check} /> : null}
          {result ? <ResultsGrid result={result} /> : null}
        </div>
      ) : (
        <div>{error ? <p className="text-sm text-rose-700">{error}</p> : null}</div>
      )}
    </section>
  );
}
