import { Link } from 'react-router';
import { ChevronRightIcon } from './icons';

export interface NextTaskTarget {
  href: string;
  label: string;
  title: string;
}

export function nextTaskTarget(
  task: { id: string; kind: string; title: string } | null | undefined,
): NextTaskTarget | undefined {
  if (!task) return undefined;
  return {
    href: `/tasks/${task.id}`,
    label: task.kind === 'quiz' ? 'Next question' : 'Next kata',
    title: task.title,
  };
}

export function NextTaskLink({ href, label, title }: NextTaskTarget) {
  return (
    <Link
      to={href}
      title={title}
      autoFocus
      className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-800"
    >
      {label}
      <ChevronRightIcon className="h-4 w-4" />
    </Link>
  );
}
