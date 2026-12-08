import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

// Use the same YAML dependency as the content loader.
export const yaml = createRequire(new URL('../../apps/api/package.json', import.meta.url))('yaml');
export async function writeText(path, text) {
  const contents = text.endsWith('\n') ? text : `${text}\n`;
  try { if (await readFile(path, 'utf8') === contents) return; }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
}
export const writeYaml = (path, value) => writeText(path, yaml.stringify(value, { lineWidth: 0 }));
export const numbered = (prefix, i) => `${prefix}-${String(i + 1).padStart(3, '0')}`;
export function quiz(title, prompt, answer, wrong, explanation) {
  return { kind: 'quiz', title, prompt, answer, wrong, explanation };
}
export function lesson(slug, title, description, tasks, extra = {}) {
  return { slug, title, description, tasks, ...extra };
}
function base(dir, t, kind) {
  const out = {
    id: t.id,
    skill: t.skill,
    kind,
    difficulty: t.difficulty ?? 1,
    title: t.title,
    prompt: './prompt.md',
  };
  if (t.runtime) out.runtime = t.runtime;
  if (t.dataset) out.dataset = t.dataset;
  if (t.dialects?.length) out.dialects = t.dialects;
  if (t.roles) out.roles = t.roles;
  if (t.competencies?.length) out.competencies = t.competencies;
  if (t.tags?.length) out.tags = t.tags;
  if (t.hints?.length) out.hints = t.hints;
  return out;
}
async function manifest(dir, t, data) {
  await writeText(join(dir, 'prompt.md'), t.prompt);
  await writeYaml(join(dir, `${t.id}.yaml`), data);
}
export async function writeQuiz(dir, t) {
  const choices = [t.answer, ...t.wrong].map(String);
  if (new Set(choices).size !== choices.length) throw Error(`Repeated option: ${t.id}`);
  const shift = [...t.id].reduce((n, c) => n + c.charCodeAt(0), 0) % choices.length;
  const options = choices.map((_, i) => ({ id: String.fromCharCode(97 + i), text: choices[(i + choices.length - shift) % choices.length] }));
  await writeText(join(dir, 'explanation.md'), t.explanation);
  await manifest(dir, t, { ...base(dir,t,'quiz'), quiz: { type:'single', options,
    correct:[options[shift].id], explanation:'./explanation.md' }, check:{ mode:'choice' } });
}
export async function writeKata(dir, t) {
  const key =
    t.runtime === 'sql' ||
    t.sandbox?.mode === 'writable' ||
    (Array.isArray(t.dialects) && t.dialects.includes('postgres'))
      ? 'postgres'
      : (t.runtime ?? 'python');
  const file = { postgres:'solution.pg.sql', clickhouse:'solution.ch.sql', python:'solution.py', excel:'solution.txt' }[key] ?? 'solution.txt';
  if (t.code) await writeText(join(dir, file), t.code);
  if (t.answers) await writeText(join(dir,'answers.json'), JSON.stringify(t.answers, null, 2));
  if (t.seed) await writeText(join(dir, 'seed.sql'), t.seed);
  if (t.assert) await writeText(join(dir, 'assert.sql'), t.assert);
  const data = {
    ...base(dir, t, t.kind ?? 'kata'),
    check: t.check,
  };
  if (t.code) data.solution = { [key]: `./${file}` };
  if (t.answers) data.answer = './answers.json';
  if (t.chart) data.chart = t.chart;
  if (t.tests) data.tests = t.tests;
  if (t.sandbox) data.sandbox = t.sandbox;
  if (t.seed) data.seed = './seed.sql';
  if (t.assert) data.assert = './assert.sql';
  if (t.notebook) {
    await writeText(join(dir,'notebook.json'), JSON.stringify(t.notebook,null,2));
    data.notebook='./notebook.json';
  }
  await manifest(dir, t, data);
}
export async function writeMock(dir,t) {
  await manifest(dir,t,{ ...base(dir,t,'mock'), mock:{duration_min:t.minutes, tasks:t.refs}, check:{mode:'rubric'} });
}
export function mocks(n, groups, title, minutes) {
  return Array.from({length:n}, (_, i) => ({
    kind:'mock', title:`${title} ${i+1}`, minutes,
    refs:groups.map((ids,g) => ids[(i*3+g)%ids.length]),
    prompt:`Set aside ${minutes} minutes. Complete the linked tasks in order. Reserve five minutes to review decisions, edge cases and assumptions.`,
  }));
}
