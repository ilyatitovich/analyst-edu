import type { TagCoverage } from '@analyst-edu/shared';
import type { PrismaService } from '../prisma/prisma.service.js';

export async function buildTagCoverage(
  prisma: Pick<PrismaService, 'task'>,
  solvedSet: Set<string>,
): Promise<TagCoverage[]> {
  const tagged = await prisma.task.findMany({
    select: { slug: true, tags: true },
  });
  const totals = new Map<string, { solved: number; total: number }>();
  for (const task of tagged) {
    if (task.tags.length === 0) {
      continue;
    }
    for (const tag of task.tags) {
      const entry = totals.get(tag) ?? { solved: 0, total: 0 };
      entry.total += 1;
      if (solvedSet.has(task.slug)) {
        entry.solved += 1;
      }
      totals.set(tag, entry);
    }
  }
  return [...totals.entries()]
    .map(([tag, counts]) => ({ tag, ...counts }))
    .sort((a, b) => a.tag.localeCompare(b.tag));
}
