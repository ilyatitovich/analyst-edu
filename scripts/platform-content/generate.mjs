#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, unlink } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { numbered, writeKata, writeMock, writeQuiz, writeText, writeYaml, yaml } from './fs-utils.mjs';
import { python } from './python.mjs';
import { pythonInterview } from './python-interview.mjs';
import { viz, vizInterview } from './viz.mjs';
import { stats } from './stats.mjs';
import { modeling } from './modeling.mjs';
import { statisticalMl } from './statistical-ml.mjs';
import { ab } from './ab.mjs';
import { excel } from './excel.mjs';
import { roles } from './roles.mjs';
import { paths } from './paths.mjs';
import { metrics } from './metrics.mjs';
import { verifyExcelAnswers } from './verify-excel.mjs';

const here=dirname(fileURLToPath(import.meta.url)), content=join(here,'../../content');
const tracks=[
  ['python','Learn Python','Analyze real tables with Python, pandas, NumPy and plotting.',python,'python'],
  ['python-interview','Python Interview','Theory, code tracing, blind pandas problems, function tests and timed interviews.',pythonInterview,'python'],
  ['statistics','Statistics','Reason about probability, inference and statistical uncertainty.',stats,'statistics'],
  ['ab-testing','A/B testing','Design experiments, assess their validity and interpret the decision.',ab,'experimentation'],
  ['viz','Visualization','Choose and build charts that support an explicit decision.',viz,'visualization'],
  ['viz-interview','Visualization Interview','Critique charts, defend encodings and design dashboards under time pressure.',vizInterview,'visualization'],
  ['modeling','Modeling','Regression and classification for analyst decisions.',modeling,'statistics'],
  ['statistical-ml','Statistical ML','Supervised and unsupervised statistical learning for data analysts.',statisticalMl,'statistics'],
  ['excel','Excel / Sheets','Build and evaluate spreadsheet formulas for analyst workflows.',excel,'spreadsheets'],
  ['career-roles','Analyst career modules','Practice role-specific decisions, cases and mixed mock interviews.',roles,'','roles'],
];
const skillSlugs=new Set(), tasksById=new Map(), meta=[];
const oldTheory=new Set([
  'pandas-basics','pandas-cleaning','pandas-groupby','pandas-merge-reshape','pandas-dates',
  'pandas-windows','numpy-vectorization','pandas-timeseries','python-stats',
  'ab-design','ab-analysis','experiment-trust','experiment-sensitivity','excel-basics','metrics-fundamentals',
  'probability-fundamentals','inference-basics','eda-fundamentals','distributions-sampling',
  'hypothesis-confidence','classical-tests','regression-basics','regression-diagnostics',
  'classification-basics','supervised-ml-basics','unsupervised-basics',
  'probability-models','dependence-mixtures','arrivals-and-states',
  'viz-chart-choice','viz-focus','viz-storytelling',
]);
const sequentialTracks=new Set(['statistics','modeling','statistical-ml','ab-testing']);
for(const [i,[slug,title,description,skills,competency,folder=slug]] of tracks.entries()){
  const skillRows=[];
  for(const [j,s] of skills.entries()){
    if(skillSlugs.has(s.slug)) throw Error(`Duplicate skill: ${s.slug}`);
    skillSlugs.add(s.slug);
    const section=`${folder}/${s.dir??s.slug}`;
    for (const [k,t] of s.tasks.entries()) {
      t.id??=numbered(s.slug,k);
      if(tasksById.has(t.id)) throw Error(`Duplicate ID: ${t.id}`);
      Object.assign(t,{skill:s.slug,dir:join(content,section,t.id),difficulty:t.difficulty??1+(k%4),
        competencies:t.competencies??s.competencies??[competency],roles:t.roles??s.roles??[]});
      tasksById.set(t.id,t);
    }
    const sequential = sequentialTracks.has(slug) && j>0 ? [skills[j-1].slug] : [];
    const legacy = ['inference-basics','ab-analysis'].includes(s.slug) ? [skills[0].slug] : [];
    const prerequisites = s.prerequisites
      ?? (sequential.length ? sequential : legacy);
    const kataCount = s.tasks.filter(t=>t.kind!=='quiz' && t.kind!=='mock').length;
    skillRows.push({slug:s.slug,title:s.title,description:s.description,theory:`./${section}/theory.md`,
      order:j+1,mastery_kata_count:Math.min(5, kataCount || 5),hard_difficulty_min:Math.min(4,Math.max(...s.tasks.map(t=>t.difficulty))),
      prerequisites});
  }
  meta.push({slug,title,description,order:i+3,unlocked:true,skills:skillRows});
}
for(const t of tasksById.values()){
  if(t.kind==='mock' && t.refs.some(id=>!tasksById.has(id))) throw Error(`Dangling mock reference: ${t.id}`);
  if(t.kind==='quiz' && new Set([t.answer,...t.wrong].map(String)).size!==t.wrong.length+1) throw Error(`Duplicate quiz option: ${t.id}`);
}
for(const p of paths){
  if(p.slug === 'product') continue;
  if(Math.abs(p.competencies.reduce((s,c)=>s+c.weight,0)-1)>1e-8 ||
    p.items.some(it=>!(it.kind==='skill'?skillSlugs:tasksById).has(it.ref))) throw Error(`Invalid path: ${p.slug}`);
}

// Keep ordinary generation Node-only. Refreshing (or verifying) answer keys
// uses the real Python solutions and both deterministic dev CSV variants.
const referenceTasks=[...tasksById.values()].filter(t=>t.runtime==='python' && ['variable','function'].includes(t.check?.mode))
  .map(({id,dataset,code,check,tests})=>({id,dataset,code,check,tests}))
  .sort((a,b)=>a.id.localeCompare(b.id));
const fingerprint=createHash('sha256').update(JSON.stringify(referenceTasks)).digest('hex');
const snapshotFile=join(here,'reference-answers.json');
if(process.argv.includes('--refresh-answers')){
  const child=spawnSync(process.env.PYTHON??'python3',[join(here,'reference.py')],{input:JSON.stringify(referenceTasks),encoding:'utf8',maxBuffer:10_000_000});
  if(child.error) throw child.error;
  if(child.status!==0) throw Error(child.stderr);
  await writeText(snapshotFile,JSON.stringify({fingerprint,answers:JSON.parse(child.stdout)},null,2));
}
let snapshot=null;
try {
  snapshot=JSON.parse(await readFile(snapshotFile,'utf8'));
} catch (error) {
  if(error.code!=='ENOENT') throw error;
}
if(snapshot && snapshot.fingerprint!==fingerprint){
  console.warn('Reference solutions changed. Run with --refresh-answers to rebuild answers.json; using placeholders for now.');
  snapshot=null;
}
for(const t of referenceTasks.filter(t=>t.check.mode==='variable')){
  const ans=snapshot?.answers?.[t.id];
  if(ans?.default!==undefined){
    tasksById.get(t.id).answers=ans;
  } else {
    tasksById.get(t.id).answers={default:0,v2:1};
  }
}

const excelCheck=verifyExcelAnswers(tasksById.values());
console.log(`Excel HyperFormula verify: checked=${excelCheck.checked} fixed=${excelCheck.fixed}`);

for(const [i,[slug,,,skills,,folder=slug]] of tracks.entries()){
  for(const [j,s] of skills.entries()){
    if(!oldTheory.has(s.slug)){
      const sample=s.tasks.find(t=>t.kind==='quiz'), drill=s.tasks.find(t=>t.kind!=='quiz' && t.kind!=='mock');
      const example=sample?`\n\n**Example.** ${sample.prompt}\n\n${sample.answer} ${sample.explanation}`:'';
      const practice=drill?`\n\n**Practice.** ${drill.prompt}`:'';
      await writeText(join(content,meta[i].skills[j].theory),`# ${s.title}\n\n${s.description}${example}${practice}`);
    }
    for(const t of s.tasks) await (t.kind==='quiz'?writeQuiz:t.kind==='mock'?writeMock:writeKata)(t.dir,t);
  }
  console.log(`${slug}: ${skills.reduce((sum,s)=>sum+s.tasks.length,0)} generated, ${skills.length} skills (${folder}/)`);
}

const handMaintainedPaths = new Set(['product', 'bi', 'data', 'marketing', 'financial']);
for(const path of paths) {
  // Block career tracks are hand-maintained (see product-track.mjs / role-track.mjs).
  if (handMaintainedPaths.has(path.slug)) continue;
  await writeYaml(join(content,'paths',`${path.slug}.yaml`),path);
}
for(const metric of metrics) await writeYaml(join(content,'metrics',`${metric.slug}.yaml`),metric);

// Migrate the original tasks, retaining their IDs, prompts, formulas, and keys.
for(const [section,id] of [
  ['python/pandas-basics','py-pandas-001'],['python/pandas-basics','py-pandas-002'],['python/python-stats','py-stats-001'],
  ['excel/excel-basics','excel-001'],['excel/excel-basics','excel-002'],
]){
  const dir=join(content,section,id), file=join(dir,`${id}.yaml`), legacy=join(dir,'answer.json'), target=join(dir,'answers.json');
  let fileRaw;
  try { fileRaw=await readFile(file,'utf8'); } catch(e){ if(e.code==='ENOENT') continue; throw e; }
  let raw;
  try { raw=await readFile(legacy,'utf8'); } catch(e){ if(e.code!=='ENOENT') throw e; }
  if(raw!==undefined) await writeText(target,JSON.stringify({default:JSON.parse(raw)},null,2));
  try {
    if(!Object.hasOwn(JSON.parse(await readFile(target,'utf8')),'default')) throw Error(`Bad legacy migration: ${id}`);
  } catch(e){
    if(e.code==='ENOENT') continue;
    throw e;
  }
  await writeText(file,fileRaw.replace('answer: ./answer.json','answer: ./answers.json'));
  if(raw!==undefined) await unlink(legacy);
}
// Replace only managed sections, leaving unrelated tracks (including their
// YAML comments/formatting) intact. Append new sections on the first run.
const trackPath=join(content,'tracks.yaml'), raw=await readFile(trackPath,'utf8');
const parts=raw.split(/(?=^  - slug: )/m), pending=new Map(meta.map(t=>[t.slug,t]));
const section=t=>yaml.stringify([t],{lineWidth:0}).trimEnd().split('\n').map(l=>`  ${l}`).join('\n')+'\n\n';
const out=parts.map(part=>{
  const key=/^  - slug: ([\w-]+)\s*$/m.exec(part)?.[1];
  if(!pending.has(key)) return part;
  const s=pending.get(key);pending.delete(key);return section(s);
}).join('')+[...pending.values()].map(section).join('');
if(yaml.parse(out).tracks.length < meta.length+2) throw Error('Missing tracks after merge');
await writeText(trackPath,out.trimEnd());
console.log(`${tasksById.size} generated tasks; ${paths.length} career paths; ${metrics.length} metric definitions.`);
