import { loadContentTasks } from './load-content-tasks.js';

async function main(): Promise<void> {
  const tasks = await loadContentTasks(
    process.env.CONTENT_ROOT ??
      new URL('../../../../content', import.meta.url).pathname,
  );
  console.log('loaded', tasks.length);
  const by: Record<string, number> = {};
  for (const { task } of tasks) {
    const key = `${task.kind}:${task.runtime}:${task.check.mode}`;
    by[key] = (by[key] ?? 0) + 1;
  }
  console.log(JSON.stringify(by, null, 2));
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
