import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../lib/api';

export function WrittenFeedbackPanel({ taskId }: { taskId: string }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);

  const feedback = useMutation({
    mutationFn: () =>
      api.writtenFeedback({
        taskId,
        text,
        checklist: [
          'States a clear recommendation',
          'References a metric or effect size',
          'Mentions a caveat or limitation',
        ],
      }),
  });

  if (!open) {
    return (
      <button
        type="button"
        className="text-sm font-medium text-teal-700 hover:underline"
        onClick={() => setOpen(true)}
      >
        Get written feedback
      </button>
    );
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-4">
      <h2 className="text-sm font-semibold text-slate-900">Written feedback</h2>
      <p className="mt-1 text-xs text-slate-500">
        Draft a conclusion; checklist grading always works, LLM grading when
        configured.
      </p>
      <textarea
        className="mt-3 w-full rounded-md border border-slate-300 p-2 text-sm"
        rows={5}
        value={text}
        onChange={(event) => setText(event.target.value)}
        placeholder="Write your analyst conclusion…"
      />
      <button
        type="button"
        disabled={text.trim().length < 20 || feedback.isPending}
        onClick={() => feedback.mutate()}
        className="mt-2 rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
      >
        {feedback.isPending ? 'Reviewing…' : 'Review'}
      </button>
      {feedback.data ? (
        <div className="mt-3 space-y-2 text-sm">
          <p className="font-medium text-slate-800">
            Score {Math.round(feedback.data.score * 100)}% · {feedback.data.provider}
          </p>
          <p className="text-slate-600">{feedback.data.summary}</p>
          <ul className="list-disc space-y-1 pl-5 text-slate-600">
            {feedback.data.checklist.map((item) => (
              <li key={item.item}>
                {item.passed ? '✓' : '✗'} {item.item}
                {item.note ? ` — ${item.note}` : ''}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
