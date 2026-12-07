import { lesson, numbered } from './fs-utils.mjs';

export function computation(dataset, title, prompt, code, hint) {
  return { runtime:'python', dataset, title, prompt:`${prompt}\n\nAssign the answer to \`result\`. Load the named table(s) from \`/data/<table>.csv\`.`,
    hints:[hint], code:`import pandas as pd\n${code}`, competencies:['python'],
    check:{ mode:'variable', expected_variable:'result', float_epsilon:0.01, hidden_variants:[`${dataset}_v2`] } };
}
const tables = [
  ['ecommerce','items','price','category','item_id'],
  ['interview','employees','salary','dept_id','emp_id'],
];
const skills = [
  ['python-core','Python for analysts','Use a list when order matters and a set for distinct values. Filtering before reducing makes the population of a statistic explicit.', [
    ['Distinct groups','count distinct nonmissing {g} values','len(set(d.{g}.dropna()))'],
    ['Above the mean','count nonmissing {v} values strictly above their arithmetic mean','sum(x > sum(values)/len(values) for x in values)'],
    ['Second distinct value','return the second-highest distinct nonmissing {v}','sorted(set(values), reverse=True)[1]'],
    ['Range','subtract the smallest nonmissing {v} from the largest','max(values) - min(values)'],
  ]],
  ['pandas-basics','Pandas basics','Inspect the grain and column types before applying a mask. Use nunique for entities and count for nonmissing observations.',[
    ['Complete rows','count rows with nonmissing {v}','d.{v}.count()'],
    ['Below median','count rows strictly below the median {v}','(d.{v} < d.{v}.median()).sum()'],
    ['Group labels','count distinct nonmissing {g} labels','d.{g}.nunique()'],
    ['Upper tail','find the mean of the ten largest nonmissing {v} values, counting ties as separate observations','d.{v}.nlargest(10).mean()'],
  ]],
  ['pandas-groupby','Grouped summaries','A grouped reduction yields one row per key. A transform broadcasts each group statistic to the rows that contributed to it.',[
    ['Largest group','find the size of the largest {g} group','d.groupby("{g}").size().max()'],
    ['Median of averages','compute each {g} mean {v}, then return the median of those means','d.groupby("{g}").{v}.mean().median()'],
    ['Above peers','count rows above their own {g} mean {v}','(d.{v} > d.groupby("{g}").{v}.transform("mean")).sum()'],
    ['Widest spread','return the largest within-{g} range of {v}','d.groupby("{g}").{v}.agg(lambda s: s.max()-s.min()).max()'],
  ]],
  ['pandas-merge-reshape','Merge and reshape','Check key uniqueness before joining. Joining a one-row-per-group lookup to many detail rows should not multiply the details.',[
    ['Join a benchmark','join the median {v} by {g} back to each record and count records strictly above it','(j.{v} > j.benchmark).sum()'],
    ['Benchmark gap','join the median {v} by {g} to each record and compute the mean absolute deviation from that lookup','(j.{v}-j.benchmark).abs().mean()'],
    ['Pivot totals','pivot to one total {v} per {g}; return the largest total','d.pivot_table(index="{g}", values="{v}", aggfunc="sum").iloc[:,0].max()'],
    ['Pivot counts','pivot to a count of nonmissing {v} per {g}; return the smallest count','d.pivot_table(index="{g}", values="{v}", aggfunc="count").iloc[:,0].min()'],
  ]],
  ['pandas-windows','Ordered windows','A rolling window measures neighboring observations, so sort by a stable key first. Set the minimum observations explicitly when partial windows are meaningful.',[
    ['Peak rolling mean','sort by {k}, discard missing {v}, and find the maximum five-row rolling mean (full windows only)','s.rolling(5).mean().max()'],
    ['Largest decline','sort by {k}, discard missing {v}, and return the minimum signed change from the previous row','s.diff().min()'],
    ['Running highs','sort by {k}, discard missing {v}, and count rows equal to the running maximum, including the first','s.eq(s.cummax()).sum()'],
    ['Ten-row volatility','sort by {k}, discard missing {v}, and find the greatest full ten-row sample standard deviation','s.rolling(10).std().max()'],
  ]],
  ['numpy-vectorization','NumPy vectorization','A Boolean array represents a row-wise predicate. Reduce the mask to a count or share without iterating over rows.',[
    ['Clip outliers','cap nonmissing {v} at its 90th percentile and report the resulting mean','np.minimum(a, np.quantile(a, .9)).mean()'],
    ['Standard score','report the largest population z-score for nonmissing {v}','((a-a.mean())/a.std()).max()'],
    ['Middle half','count nonmissing {v} within the inclusive 25th to 75th percentile range using linear interpolation','np.count_nonzero((a>=np.quantile(a,.25)) & (a<=np.quantile(a,.75)))'],
    ['Squared deviations','compute the mean squared deviation of nonmissing {v} from the median','np.square(a-np.median(a)).mean()'],
  ]],
  ['python-stats','Statistical summaries','Report a statistic together with the unit of observation. Sample dispersion uses n−1; the standard error of a mean scales with the square root of the sample size.',[
    ['Interquartile range','find the interquartile range of nonmissing {v} using linear interpolation','d.{v}.quantile(.75)-d.{v}.quantile(.25)'],
    ['Standard error','estimate the standard error of the mean {v} using sample standard deviation','d.{v}.sem()'],
    ['Relative dispersion','divide the sample standard deviation of {v} by its mean','d.{v}.std()/d.{v}.mean()'],
    ['Lower confidence bound','compute the lower bound of a normal-approximation 95% interval for mean {v}, using 1.96 standard errors','d.{v}.mean()-1.96*d.{v}.sem()'],
  ]],
  ['python-plotting','Plotting with Python','Choose an aggregation before choosing a mark. A category bar chart needs a single quantity per category; verify the plotted values separately from their styling.',[
    ['Plot group medians','make a bar plot of median {v} by {g}; return the tallest bar height','median'],
    ['Plot group totals','make a bar plot of total {v} by {g}; return the tallest bar height','sum'],
    ['Plot group counts','make a bar plot of nonmissing {v} counts by {g}; return the tallest bar height','count'],
    ['Plot group means','make a bar plot of mean {v} by {g}; return the tallest bar height','mean'],
  ]],
];
function build([slug,title,description,ops]) {
  const tasks=tables.flatMap(([dataset,table,v,g,k])=>ops.map(([name,ask,expr],i)=>{
    const sub=x=>x.replaceAll('{v}',v).replaceAll('{g}',g).replaceAll('{k}',k);
    let setup=`d = pd.read_csv("/data/${table}.csv")`;
    if(slug==='python-core') setup+=`\nvalues = d.${v}.dropna().tolist()`;
    if(slug==='pandas-merge-reshape' && i<2) setup+=`\nlookup = d.groupby("${g}").${v}.median().rename("benchmark")\nj = d.join(lookup, on="${g}", validate="many_to_one")`;
    if(slug==='pandas-windows') setup+=`\ns = d.sort_values("${k}").${v}.dropna()`;
    if(slug==='numpy-vectorization') setup+=`\nimport numpy as np\na = d.${v}.dropna().to_numpy()`;
    if(slug==='python-plotting') {
      setup+=`\nimport matplotlib.pyplot as plt\nseries = d.groupby("${g}").${v}.${expr}()\nax = series.plot.bar(ylabel="${v}")`;
      expr='max(bar.get_height() for bar in ax.patches)';
    }
    return computation(dataset,`${name}: ${table}`,`Using \`${table}\`, ${sub(ask)}.`,`${setup}\nresult = float(${sub(expr)})`,description);
  }));
  return lesson(slug,title,description,tasks);
}
const dates = [
  ['interview','employees','hire_date'],['interview','salary_history','valid_from'],
].flatMap(([dataset,table,col])=>[
  ['Weekend share','the fraction of rows dated Saturday or Sunday','(dt.dt.dayofweek >= 5).mean()'],
  ['Peak hiring or change month','the maximum number of rows in any calendar year-month','dt.dt.to_period("M").value_counts().max()'],
  ['Calendar coverage','the number of elapsed whole days from the earliest to the latest date','(dt.max()-dt.min()).days'],
  ['Active dates','the number of distinct calendar dates','dt.dt.normalize().nunique()'],
].map(([title,ask,expr])=>computation(dataset,`${title}: ${table}`,`Using ${table}.${col}, return ${ask}.`,`dt = pd.to_datetime(pd.read_csv("/data/${table}.csv").${col})\nresult = float(${expr})`,'Parse dates before extracting calendar fields.')));
const cleaning = [['interview','employees','manager_id','name'],['interview','salary_history','valid_to','valid_from']].flatMap(([dataset,table,nullable,text])=>[
  ['Missing field',`count missing ${nullable} values`,`d.${nullable}.isna().sum()`],
  ['Complete subset',`count distinct ${text} among rows with nonmissing ${nullable}`,`d.dropna(subset=["${nullable}"]).${text}.nunique()`],
  ['Normalize labels',`trim and lowercase ${text} as text, then count distinct nonmissing values`,`d.${text}.astype("string").str.strip().str.lower().nunique()`],
  ['Deduplicate pairs',`count duplicate (${nullable}, ${text}) pairs beyond their first occurrence, treating repeated missing keys as equal`,`d.duplicated(["${nullable}", "${text}"]).sum()`],
].map(([title,ask,expr])=>computation(dataset,`${title}: ${table}`,`In ${table}, ${ask}.`,`d = pd.read_csv("/data/${table}.csv")\nresult = int(${expr})`,'Decide whether missing values should be dropped or treated as a group.')));
export const python = skills.map(build);
python.splice(5,0,lesson('pandas-dates','Dates and calendars','Parse timestamps before extracting month or weekday. Keep the calendar year in monthly groups to avoid combining different years.',dates),lesson('pandas-cleaning','Cleaning messy tables','Distinguish missing fields from duplicate records. Choose a business key and define how missing keys participate in deduplication.',cleaning));
for(const s of python) s.tasks.forEach((t,i)=>t.id=numbered(`py-${s.slug}`,i));
