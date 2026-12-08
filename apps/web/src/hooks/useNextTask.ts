import { useQuery } from '@tanstack/react-query';
import { nextTaskTarget } from '../components/NextTaskLink';
import { api } from '../lib/api';

export function useNextTask(skillSlug: string, taskId: string, enabled = true) {
  const skill = useQuery({
    queryKey: ['curriculum', 'skills', skillSlug],
    queryFn: () => api.getSkill(skillSlug),
    enabled,
  });
  const tasks = skill.data?.tasks ?? [];
  const index = tasks.findIndex((item) => item.id === taskId);
  const next =
    index >= 0 && index < tasks.length - 1 ? tasks[index + 1] : undefined;
  return nextTaskTarget(enabled ? next : undefined);
}
