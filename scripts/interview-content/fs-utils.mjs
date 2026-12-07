import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

export async function writeText(path, contents) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents.endsWith('\n') ? contents : `${contents}\n`, 'utf8');
}

export async function writeQuiz({
  root,
  section,
  id,
  skill,
  difficulty,
  title,
  prompt,
  tags,
  type = 'single',
  options,
  correct,
  explanation,
}) {
  const dir = join(root, 'content/sql-interview', section, id);
  const yaml = [
    `id: ${id}`,
    `skill: ${skill}`,
    `kind: quiz`,
    `difficulty: ${difficulty}`,
    `title: ${JSON.stringify(title)}`,
    `prompt: ./prompt.md`,
    `tags: [${tags.map((t) => JSON.stringify(t)).join(', ')}]`,
    `quiz:`,
    `  type: ${type}`,
    `  options:`,
    ...options.map(
      (o) =>
        `    - { id: ${JSON.stringify(o.id)}, text: ${JSON.stringify(o.text)} }`,
    ),
    `  correct: [${correct.map((c) => JSON.stringify(c)).join(', ')}]`,
    `  explanation: ./explanation.md`,
    `check:`,
    `  mode: choice`,
    ``,
  ].join('\n');

  await writeText(join(dir, `${id}.yaml`), yaml);
  await writeText(join(dir, 'prompt.md'), prompt);
  await writeText(join(dir, 'explanation.md'), explanation);
}

export async function writeKata({
  root,
  baseDir,
  id,
  skill,
  difficulty,
  title,
  prompt,
  hints = [],
  tags = [],
  dataset,
  dialects = ['postgres', 'clickhouse'],
  theoryRefs = [],
  hiddenVariants,
  mode = 'resultset',
  orderSensitive = false,
  pg,
  ch,
}) {
  const dir = join(root, baseDir, id);
  const variants =
    hiddenVariants ??
    (dataset.endsWith('_v2') ? [] : [`${dataset}_v2`]);
  const yaml = [
    `id: ${id}`,
    `skill: ${skill}`,
    `difficulty: ${difficulty}`,
    `dataset: ${dataset}`,
    `dialects: [${dialects.join(', ')}]`,
    `title: ${JSON.stringify(title)}`,
    `prompt: ./prompt.md`,
    `theory_refs: [${theoryRefs.map((t) => JSON.stringify(t)).join(', ')}]`,
    `hints:`,
    ...hints.map((h) => `  - ${JSON.stringify(h)}`),
    ...(tags.length
      ? [`tags: [${tags.map((t) => JSON.stringify(t)).join(', ')}]`]
      : []),
    `solution:`,
    ...(dialects.includes('postgres') ? [`  postgres: ./solution.pg.sql`] : []),
    ...(dialects.includes('clickhouse')
      ? [`  clickhouse: ./solution.ch.sql`]
      : []),
    `check:`,
    `  mode: ${mode}`,
    `  order_sensitive: ${orderSensitive}`,
    `  float_epsilon: 0.01`,
    `  hidden_variants: [${variants.join(', ')}]`,
    ``,
  ].join('\n');

  await writeText(join(dir, `${id}.yaml`), yaml);
  await writeText(join(dir, 'prompt.md'), prompt);
  if (dialects.includes('postgres')) {
    await writeText(join(dir, 'solution.pg.sql'), pg);
  }
  if (dialects.includes('clickhouse')) {
    await writeText(join(dir, 'solution.ch.sql'), ch ?? pg);
  }
}

export async function writeMock({
  root,
  id,
  title,
  prompt,
  difficulty,
  durationMin,
  tasks,
}) {
  const dir = join(root, 'content/sql-interview/mock', id);
  const yaml = [
    `id: ${id}`,
    `skill: iv-mock`,
    `kind: mock`,
    `difficulty: ${difficulty}`,
    `title: ${JSON.stringify(title)}`,
    `prompt: ./prompt.md`,
    `tags: ["mock"]`,
    `mock:`,
    `  duration_min: ${durationMin}`,
    `  tasks:`,
    ...tasks.map((t) => `    - ${t}`),
    `check:`,
    `  mode: rubric`,
    ``,
  ].join('\n');
  await writeText(join(dir, `${id}.yaml`), yaml);
  await writeText(join(dir, 'prompt.md'), prompt);
}
