import type { KataStatus } from '@analyst-edu/shared';

export function kataStatusMap(
  entries: { taskId: string; status: 'attempted' | 'solved' }[] | undefined,
): Map<string, Exclude<KataStatus, 'todo'>> {
  const map = new Map<string, Exclude<KataStatus, 'todo'>>();
  for (const entry of entries ?? []) {
    if (entry.status === 'solved') {
      map.set(entry.taskId, 'solved');
    } else if (map.get(entry.taskId) !== 'solved') {
      map.set(entry.taskId, 'attempted');
    }
  }
  return map;
}

export function resolveKataStatus(
  taskId: string,
  statuses: Map<string, Exclude<KataStatus, 'todo'>>,
): KataStatus {
  return statuses.get(taskId) ?? 'todo';
}
