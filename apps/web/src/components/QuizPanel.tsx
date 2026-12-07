import { useState } from 'react';
import { Markdown } from './Markdown';

export interface QuizOption {
  id: string;
  text: string;
}

interface QuizPanelProps {
  type: 'single' | 'multiple';
  options: QuizOption[];
  disabled?: boolean;
  submitting?: boolean;
  explanation?: string;
  correct?: string[];
  passed?: boolean | null;
  onSubmit: (selected: string[]) => void;
}

export function QuizPanel({
  type,
  options,
  disabled = false,
  submitting = false,
  explanation,
  correct,
  passed = null,
  onSubmit,
}: QuizPanelProps) {
  const [selected, setSelected] = useState<string[]>([]);

  function toggle(id: string) {
    if (disabled || passed !== null) return;
    if (type === 'single') {
      setSelected([id]);
      return;
    }
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {options.map((option) => {
          const isSelected = selected.includes(option.id);
          const isCorrect = correct?.includes(option.id);
          const showResult = passed !== null;
          return (
            <li key={option.id}>
              <label
                className={[
                  'flex cursor-pointer items-start gap-3 rounded-lg border px-3 py-2 text-sm',
                  isSelected
                    ? 'border-teal-500 bg-teal-50'
                    : 'border-slate-200 bg-white',
                  showResult && isCorrect ? 'ring-1 ring-emerald-400' : '',
                  showResult && isSelected && !isCorrect
                    ? 'ring-1 ring-rose-400'
                    : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              >
                <input
                  type={type === 'single' ? 'radio' : 'checkbox'}
                  name="quiz-option"
                  className="mt-1"
                  checked={isSelected}
                  disabled={disabled || passed !== null}
                  onChange={() => toggle(option.id)}
                />
                <span className="text-slate-800">{option.text}</span>
              </label>
            </li>
          );
        })}
      </ul>

      {passed === null ? (
        <button
          type="button"
          disabled={disabled || submitting || selected.length === 0}
          onClick={() => onSubmit(selected)}
          className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-50"
        >
          {submitting ? 'Checking…' : 'Submit answer'}
        </button>
      ) : (
        <div
          className={
            passed
              ? 'rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900'
              : 'rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900'
          }
        >
          <p className="font-medium">{passed ? 'Correct' : 'Incorrect'}</p>
          {explanation ? (
            <div className="mt-2 prose prose-sm max-w-none">
              <Markdown>{explanation}</Markdown>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
