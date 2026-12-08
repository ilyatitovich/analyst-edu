import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { CheckDiff } from './CheckDiff';
import { nextTaskTarget } from './NextTaskLink';
import { QuizPanel } from './QuizPanel';

const nextQuestion = nextTaskTarget({
  id: 'sql-foundations-q-002',
  kind: 'quiz',
  title: 'Keys',
});

afterEach(() => {
  cleanup();
});

describe('correct-answer next task', () => {
  it('puts the next question link in the correct block', () => {
    render(
      <MemoryRouter>
        <QuizPanel
          type="single"
          options={[{ id: 'd', text: 'A relation' }]}
          passed
          correct={['d']}
          nextTask={nextQuestion}
          onSubmit={() => undefined}
        />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'Next question' });
    expect(link.closest('div')?.textContent).toContain('Correct');
    expect(link.getAttribute('href')).toBe('/tasks/sql-foundations-q-002');
    expect(link.getAttribute('title')).toBe('Keys');
  });

  it('keeps the next link off a failed answer', () => {
    render(
      <QuizPanel
        type="single"
        options={[{ id: 'a', text: 'Nope' }]}
        passed={false}
        nextTask={nextQuestion}
        onSubmit={() => undefined}
      />,
    );

    expect(screen.getByText('Incorrect')).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Next question' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy();
  });

  it('puts the next kata link in the passed block', () => {
    const nextKata = nextTaskTarget({
      id: 'sql-foundations-002',
      kind: 'sql',
      title: 'Filter rows',
    });

    render(
      <MemoryRouter>
        <CheckDiff check={{ passed: true }} nextTask={nextKata} />
      </MemoryRouter>,
    );

    const link = screen.getByRole('link', { name: 'Next kata' });
    expect(link.getAttribute('href')).toBe('/tasks/sql-foundations-002');
    expect(link.parentElement?.className).toContain('bg-emerald-50');
    expect(link.parentElement?.className).toContain('text-emerald-900');
  });
});
