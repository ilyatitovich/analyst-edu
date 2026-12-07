import { Link } from 'react-router';
import type { ProfileSkill } from '@analyst-edu/shared';
import { ProgressRing } from '../ProgressRing';

interface SkillMasteryListProps {
  skills: ProfileSkill[];
}

export function SkillMasteryList({ skills }: SkillMasteryListProps) {
  if (skills.length === 0) {
    return (
      <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
        <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
          Skills
        </h2>
        <p className="mt-2 text-sm text-[var(--ds-gray-900)]">
          No skill progress yet.
        </p>
      </section>
    );
  }

  const ordered = [...skills].sort((a, b) => {
    if (a.mastered !== b.mastered) return a.mastered ? -1 : 1;
    return b.solvedKataCount - a.solvedKataCount;
  });

  return (
    <section className="rounded-xl border border-[var(--ds-border-color)] bg-[var(--ds-background-100)] p-5 shadow-[var(--ds-shadow-sm)]">
      <h2 className="text-lg font-semibold tracking-tight text-[var(--ds-gray-1000)]">
        Skills
      </h2>
      <ul className="mt-4 divide-y divide-[var(--ds-border-color)]">
        {ordered.map((skill) => (
          <li key={skill.skillSlug} className="flex items-center gap-3 py-3">
            <ProgressRing
              value={skill.solvedKataCount}
              max={skill.masteryKataCount}
              size={44}
              stroke={4}
              mastered={skill.mastered}
              label={`${skill.title}: ${skill.solvedKataCount} of ${skill.masteryKataCount}`}
            />
            <div className="min-w-0 flex-1">
              <Link
                to={`/learn/${skill.trackSlug}/${skill.skillSlug}`}
                className="font-medium text-[var(--ds-gray-1000)] hover:underline"
              >
                {skill.title}
              </Link>
              <p className="text-xs text-[var(--ds-gray-900)]">
                {skill.mastered
                  ? 'Mastered'
                  : `${skill.solvedKataCount}/${skill.masteryKataCount} katas`}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
