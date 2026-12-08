import { cards, deck } from './decks.mjs';
import { lesson, mocks, numbered, quiz } from './fs-utils.mjs';
import { computation } from './python.mjs';

const theory=[
  ['core','Core Python','Choose a collection by its contract: order, mutability, uniqueness and lookup semantics.',cards(`
Distinct identifiers|An export contains repeated user IDs; only membership matters.|Build a set of IDs.|A set represents each hashable key once.
Ordered deduplication|Keep only the first occurrence of each channel without changing the order.|Use list(dict.fromkeys(channels)).|Insertion order retains the first position of a dictionary key.
Immutable keys|A lookup uses a pair of integer IDs as one dictionary key.|Use a tuple of the two integers.|A tuple of hashable elements is itself hashable.
Missing lookup|A missing product in a dictionary should contribute zero.|Read counts.get(product, 0).|get supplies a fallback without inserting a key.
Aliasing|Appending to a copied outer list must not change its original length.|Create a new outer list with list(original).|A shallow copy has independent outer storage but still shares nested objects.
Paired iteration|Two equal-length lists store matching IDs and scores.|Iterate over zip(ids, scores).|Each pair contains values from the same position.
Stable ties|Records are in arrival order; equal prices must retain that order.|Sort once by price with sorted and a key function.|Python sorting is stable among equal keys.
Streaming input|You need a running total from a file that cannot fit in memory.|Pass a generator of values to sum.|A generator yields one item at a time without storing all prior items.
Numbered rows|Attach consecutive row numbers starting at one to an iterable.|Use enumerate(rows, start=1).|The counter advances alongside the original iterator.
Independent defaults|Repeated calls to a helper unexpectedly share a default list.|Default to None and create a fresh list inside the function.|Default argument expressions are evaluated at definition time.
Boolean zeros|A filter must keep zero revenue but omit None.|Test value is not None.|Zero is false in a truth test but is a real observation.
Strict sequence lengths|Paired columns must fail loudly when their lengths differ.|Use zip(left, right, strict=True).|Strict zip detects an exhausted iterable before its peers.`)],
  ['pandas','Pandas reasoning','Reason about the grain, index and null semantics before choosing an operation.',cards(`
Aligned arithmetic|Two Series represent the same customers in different row orders.|Add the Series indexed by customer ID.|Series arithmetic matches index labels rather than physical positions.
Validated lookup|A sales line should match at most one product record.|Merge on product_id with validate="many_to_one".|Validation rejects duplicate keys in the lookup table.
Count all rows|You need group sizes including rows whose amount is missing.|Use groupby(...).size().|Size counts rows without inspecting a value column.
Known amounts|You need the number of measured amounts per group.|Count the amount Series within each group.|Count excludes missing measurements.
Peer benchmark|Each record needs its department average without changing the row count.|Use groupby(...).transform("mean").|Transform broadcasts a group statistic to the original rows.
First observed row|You need the exact earliest record per customer, including its missing fields.|Sort by event time and use drop_duplicates on customer ID.|Keeping a whole row cannot splice values from different records.
Long format|Four quarterly revenue columns must become quarter-value records.|Use melt with the account identifier as id_vars.|Unpivoting turns column labels into values of a new variable.
Repeated pairs|A customer can have several purchases in a month; build monthly customer totals in wide form.|Use pivot_table with aggfunc="sum".|Pivot tables aggregate repeated index-column pairs.
Missing group keys|Revenue from unknown channels must appear as its own group.|Pass dropna=False when grouping by channel.|The missing label is retained as a grouping key.
Date slicing|Timestamp strings use explicit offsets from several time zones.|Parse with to_datetime(..., utc=True) before comparing instants.|Normalization puts all offsets on a common timeline.
Window order|Find the previous invoice amount within each account.|Sort by account and issue time before grouped shift.|Shift uses the existing row order inside each group.
Disjoint sources|You need to stack equally shaped monthly extracts vertically.|Concatenate the frames along rows.|Concatenation stacks observations without matching join keys.
Equal-count bins|Price tiers should each contain about the same number of SKUs.|Use qcut on price.|qcut targets equal counts; cut targets equal widths.
Equal-width bins|Bucket ages into fixed 10-year widths.|Use cut with explicit bin edges.|cut places values into equal-width (or custom-edge) intervals.
Cross tab counts|You need counts of plan by region including a totals margin.|Use crosstab with margins=True.|crosstab summarizes two categorical axes.
Calendar weeks|Daily logins must become week totals including empty weeks.|Set a DatetimeIndex and resample to weeks.|resample aligns to the calendar; period groupby alone skips empty bins.
Read-time dates|A CSV timestamp column will be filtered by month repeatedly.|Pass parse_dates for that column in read_csv.|Parsing once at load avoids repeated string conversions.
JSON nested rows|API payloads are JSON lines with a nested user object.|Normalize nested records before analysis.|json_normalize flattens nested objects into columns.`)],
  ['perf','Performance tradeoffs','Measure the bottleneck, reduce the data early, and preserve the original result grain when optimizing.',cards(`
Column projection|A wide CSV query needs only the account and amount fields.|Pass usecols to read_csv.|Unneeded columns never enter the materialized frame.
Repeated labels|A large column contains only a few repeated long strings.|Consider categorical representation.|Repeated labels can share a category dictionary.
Chunk aggregation|A CSV exceeds memory and you only need sums per key.|Aggregate each chunk, then sum the partial totals by key.|Sums are additive across disjoint partitions.
Mean of chunks|Unequal-sized chunks have different average order values.|Combine sums and nonmissing counts before dividing.|An unweighted mean of chunk means gives small chunks too much influence.
Vector arithmetic|A Python row loop only multiplies quantity by price.|Multiply the two numeric Series directly.|Array operations avoid per-row Python callbacks.
Repeated growth|A loop repeatedly appends new frames to an expanding frame.|Collect frames and concatenate once.|Repeated rebuilding copies earlier rows unnecessarily.
Cardinality blowup|A join is slow and unexpectedly returns far more rows than either input.|Profile multiplicity on both sides of the join key.|Repeated matches on both sides multiply matching pairs.
Memory measurement|Object columns look unexpectedly cheap in a shallow memory report.|Inspect memory_usage(deep=True).|Deep accounting includes memory held by object values.
Top values|You need ten largest numeric values but no complete ordering.|Use nlargest(10) on the numeric Series.|Partial selection can avoid sorting the entire sequence.
Redundant parsing|The same timestamp strings are parsed in every report stage.|Parse once and reuse the datetime column.|Repeating a conversion adds work without changing the result.
Projection before joins|A lookup contains hundreds of unused feature columns.|Retain only the join key and requested attributes before merging.|Narrower intermediate rows require less memory and copying.
Benchmark design|Two candidate implementations run on different random inputs.|Time both on identical representative input and check equal output.|An optimization comparison needs equivalent workload and behavior.`)],
];
const skills=theory.map(([s,t,desc,c],i)=>lesson(`pyiv-theory-${s}`,`${t} interview questions`,desc,deck(c,[34,Math.min(36,3*c.length),33][i])));
const predictions=[];
for(let i=0;i<5;i++){
  const a=i+2,b=i+5;
  for(const [name,code,value,reason] of [
    ['Aliased list',`x = [${a}]\ny = x\ny.append(${b})\nprint(sum(x))`,a+b,'Both names point to the same list.'],
    ['Dictionary replacement',`d = {"x": ${a}}\nd.update({"x": ${b}})\nprint(sum(d.values()))`,b,'Updating an existing key replaces its value.'],
    ['Slice stop',`print(sum(range(${a}, ${a+4})[1:3]))`,2*a+3,'The start is included and the stop is excluded.'],
    ['Index alignment',`import pandas as pd\ns = pd.Series([${a}, ${b}], index=["y","x"])\nt = pd.Series([1, 3], index=["x","y"])\nprint((s*t)["y"])`,a*3,'The product uses the two values labeled y.'],
    ['Difference',`import pandas as pd\ns = pd.Series([${a}, ${b}, ${b+a}])\nprint(int(s.diff().sum()))`,b,'Successive differences telescope to the last value minus the first.'],
    ['Grouped count',`import pandas as pd\nd = pd.DataFrame({"g": ["x"]*${a} + ["y"], "v": [None] + [4]*${a}})\nprint(d.groupby("g").v.count()["x"])`,a-1,'The x group contains one null, which count excludes.'],
  ]) predictions.push(quiz(`${name}: trace ${i+1}`,`What number does this program print?\n\n\`\`\`python\n${code}\n\`\`\``,String(value),[String(value+1),String(value-1),String(value+3)],reason));
}
skills.push(lesson('pyiv-predict-output','Predict the output','Trace the index, evaluation order and collection identity. Write out intermediate values before running the snippet.',predictions));
const classics=[
  ['easy','Classic filters and counts',[
    ['Nonmissing observations','count nonmissing {v} values','d.{v}.count()'],
    ['Distinct groups','count distinct nonmissing {g} keys','d.{g}.nunique()'],
    ['Maximum value','return the largest nonmissing {v}','d.{v}.max()'],
    ['Below midpoint','count rows with {v} below the median','(d.{v}<d.{v}.median()).sum()'],
    ['Unique measurements','count distinct nonmissing {v} values','d.{v}.nunique()'],
  ]],
  ['medium','Classic group problems',[
    ['Group leaders','count all rows tied for the highest {v} within their {g}','d.{v}.eq(gr.transform("max")).sum()'],
    ['Second distinct','return the second-highest distinct nonmissing {v}','d.{v}.dropna().drop_duplicates().nlargest(2).min()'],
    ['Typical group','calculate the median of group mean {v} across {g}','gr.mean().median()'],
    ['Unbalanced groups','report the largest group size minus the smallest group size across {g}','gr.size().max()-gr.size().min()'],
    ['Extreme ranges','find the maximum within-{g} spread (maximum minus minimum) of {v}','(gr.max()-gr.min()).max()'],
  ]],
  ['hard','Classic ranks and peer comparisons',[
    ['Dense rank ties','count all records in the top two distinct {v} values within each {g}, excluding nulls','gr.rank(method="dense",ascending=False).le(2).sum()'],
    ['Within-group residual','calculate the mean absolute deviation of each {v} from its own {g} mean','(d.{v}-gr.transform("mean")).abs().mean()'],
    ['Most concentrated group','find the largest share that one {v} contributes to its group total','(d.{v}/gr.transform("sum")).max()'],
    ['Leave-one-out peers','count rows whose {v} exceeds the mean of all OTHER nonmissing {v} in the same {g}; omit singleton groups','(d.{v} > (gr.transform("sum")-d.{v})/(gr.transform("count")-1).replace(0,float("nan"))).sum()'],
  ]],
];
for(const [level,title,ops] of classics) {
  const tasks=[['employees','salary','dept_id'],['products','price','category'],['scores','score','subject']].flatMap(([table,v,g])=>ops.map(([label,ask,expr])=>{
    const sub=x=>x.replaceAll('{v}',v).replaceAll('{g}',g);
    return {...computation('interview',`${label}: ${table}`,`In ${table}, ${sub(ask)}.`,`d = pd.read_csv("/data/${table}.csv")\ngr = d.groupby("${g}").${v}\nresult = float(${sub(expr)})`,'Separate the group statistic from the final reduction.'),difficulty:{easy:1,medium:3,hard:4}[level]};
  }));
  skills.push(lesson(`pyiv-classic-${level}`,title,'Identify the requested grain and handling of ties before reducing. Check a tiny group by hand, then generalize.',tasks.slice(0,level==='hard'?12:14)));
}
const functions=[
  ['total','Return the sum.','sum(xs)',a=>a.reduce((s,n)=>s+n,0)],
  ['nonzero_count','Count nonzero observations.','sum(x != 0 for x in xs)',a=>a.filter(x=>x!==0).length],
  ['positive_sum','Sum only positive observations.','sum(x for x in xs if x > 0)',a=>a.reduce((s,n)=>s+Math.max(n,0),0)],
  ['distinct_count','Count distinct values.','len(set(xs))',a=>new Set(a).size],
  ['first_seen','Remove duplicates, retaining first occurrence order.','list(dict.fromkeys(xs))',a=>[...new Set(a)]],
  ['increasing_pairs','Count adjacent pairs in strictly increasing order.','sum(b > a for a,b in zip(xs,xs[1:]))',a=>a.filter((x,i)=>i && x>a[i-1]).length],
  ['clipped','Replace negative values with zero, retaining order.','[max(0,x) for x in xs]',a=>a.map(x=>Math.max(0,x))],
  ['span','Return maximum minus minimum, or zero if empty.','max(xs)-min(xs) if xs else 0',a=>a.length?Math.max(...a)-Math.min(...a):0],
  ['repeat_count','Count occurrences beyond the first of each value.','len(xs)-len(set(xs))',a=>a.length-new Set(a).size],
  ['last_three','Return the last three observations in their original order (all if fewer).','xs[-3:]',a=>a.slice(-3)],
  ['deltas','Return consecutive signed differences (later minus earlier).','[b-a for a,b in zip(xs,xs[1:])]',a=>a.slice(1).map((x,i)=>x-a[i])],
  ['above_mean','Count values strictly above their mean; return zero if empty.','sum(x*len(xs) > sum(xs) for x in xs)',a=>a.filter(x=>x*a.length>a.reduce((s,n)=>s+n,0)).length],
  ['bottom_two','Return the two smallest distinct values ascending, or fewer if unavailable.','sorted(set(xs))[:2]',a=>[...new Set(a)].sort((a,b)=>a-b).slice(0,2)],
  ['running_total','Return the cumulative totals in order.','list(accumulate(xs))',a=>a.map((_,i)=>a.slice(0,i+1).reduce((s,n)=>s+n,0))],
  ['loss_count','Count negative observations.','sum(x<0 for x in xs)',a=>a.filter(x=>x<0).length],
  ['absolute_total','Return the sum of absolute values.','sum(map(abs,xs))',a=>a.reduce((s,n)=>s+Math.abs(n),0)],
  ['zero_positions','Return the zero-based indices of all zeros.','[i for i,x in enumerate(xs) if x==0]',a=>a.flatMap((x,i)=>x===0?[i]:[])],
  ['winsorize','Clamp each value to the closed interval [0,5].','[min(5,max(0,x)) for x in xs]',a=>a.map(x=>Math.min(5,Math.max(0,x)))],
  ['longest_gain','Return the length of the longest consecutive run of positive values, or zero.','max((sum(1 for _ in g) for k,g in groupby(xs,key=lambda x:x>0) if k),default=0)',a=>a.reduce(([s,b],x)=>x>0?[s+1,Math.max(b,s+1)]:[0,b],[0,0])[1]],
  ['middle_value','Return the median, or zero if empty.','median(xs) if xs else 0',a=>{const s=[...a].sort((a,b)=>a-b);return s.length?(s[(s.length-1)>>1]+s[s.length>>1])/2:0;}],
];
skills.push(lesson('pyiv-function','Testable Python functions','Treat examples as contracts. Include empty inputs, repeated values and signed values to distinguish implementations that agree on a happy path.',functions.map(([name,ask,expr,expected])=>({
  runtime:'python',title:name.replaceAll('_',' '),prompt:`Implement \`${name}(xs)\` for a list of integers. ${ask} Return the answer; do not print it.`,
  code:`${name==='running_total'?'from itertools import accumulate\n\n':name==='longest_gain'?'from itertools import groupby\n\n':name==='middle_value'?'from statistics import median\n\n':''}def ${name}(xs):\n    return ${expr}`,
  tests:{cases:[[],[0],[3,3,-2,0,8],[6,2,2,-1]].map((input,i)=>({id:`input-${i+1}`,input,expected:expected(input)}))},
  check:{mode:'function',expected_function:name},
}))));
const caseStudies=[
  ['Compensation review','employees','HR flags employees paid more than 1.25 times their department median. How many records need review?','(d.salary > 1.25*d.groupby("dept_id").salary.transform("median")).sum()'],
  ['Management span','employees','Workforce planning wants the median direct-report count among managers with at least one report. Exclude missing manager IDs.','d.manager_id.value_counts().median()'],
  ['Payroll exposure','employees','Finance wants the fraction of total nonmissing salaries attributable to the department with the largest payroll.','d.groupby("dept_id").salary.sum().max()/d.salary.sum()'],
  ['Hiring wave','employees','Recruiting wants to staff for its busiest month. Report the largest hire count in one calendar year-month.','pd.to_datetime(d.hire_date).dt.strftime("%Y-%m").value_counts().max()'],
  ['Catalog concentration','products','Merchandising needs the fraction of catalog products in its largest category by item count.','d.category.value_counts(normalize=True).max()'],
  ['Premium pricing','products','Flag products priced at least twice the median of their own category. How many products are flagged?','(d.price>=2*d.groupby("category").price.transform("median")).sum()'],
  ['Geographic exposure','customers','Sales wants the share of all registered customers from the three countries with the largest customer counts combined.','d.country.value_counts().nlargest(3).sum()/len(d)'],
  ['Intervention list','scores','Tutors need the count of distinct students who scored below 60 in at least one subject.','d.loc[d.score<60,"student_id"].nunique()'],
  ['Subject imbalance','scores','The assessment team wants the difference between the highest and lowest subject-level mean score.','d.groupby("subject").score.mean().max()-d.groupby("subject").score.mean().min()'],
  ['Compensation history','salary_history','Audit requests the fraction of employees in salary history with more than one historical salary record.','d.groupby("emp_id").size().gt(1).mean()'],
];
skills.push(lesson('pyiv-cases','Applied interview cases','Translate a business decision into a reproducible metric. Specify the population, time basis, treatment of nulls and comparison group.',caseStudies.map(([title,table,ask,expr])=>({
  ...computation('interview',title,`${ask} Use \`${table}\`.`,`d = pd.read_csv("/data/${table}.csv")\nresult = float(${expr})`,'Identify the population before reducing to a single metric.'),tags:['case'],difficulty:4,
}))));
for(const s of skills) s.tasks.forEach((t,i)=>{t.id=numbered(s.slug,i);t.runtime??='python';});
skills.push(lesson('pyiv-mock','Timed Python interviews','Budget time for reasoning, coding and testing. State the expected shape and edge cases before implementing a solution.',mocks(6,skills.map(s=>s.tasks.map(t=>t.id)),'Python interview circuit',55)));
export const pythonInterview=skills;
