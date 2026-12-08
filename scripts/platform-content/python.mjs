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

function tableOps(slug, title, description, ops, setupFor) {
  const tasks = tables.flatMap(([dataset, table, v, g, k]) => ops.map(([name, ask, expr], i) => {
    const sub = x => x.replaceAll('{v}', v).replaceAll('{g}', g).replaceAll('{k}', k).replaceAll('{table}', table);
    const setup = setupFor({ slug, i, name, dataset, table, v, g, k, expr: sub(expr) });
    return computation(dataset, `${name}: ${table}`, `Using \`${table}\`, ${sub(ask)}.`, `${setup}\nresult = float(${sub(expr)})`, description);
  }));
  return lesson(slug, title, description, tasks);
}

const pythonCore = tableOps(
  'python-core',
  'Python for analysts',
  'Use a list when order matters and a set for distinct values. Filtering before reducing makes the population of a statistic explicit.',
  [
    ['Distinct groups', 'count distinct nonmissing {g} values', 'len(set(d.{g}.dropna()))'],
    ['Above the mean', 'count nonmissing {v} values strictly above their arithmetic mean', 'sum(x > sum(values)/len(values) for x in values)'],
    ['Second distinct value', 'return the second-highest distinct nonmissing {v}', 'sorted(set(values), reverse=True)[1]'],
    ['Range', 'subtract the smallest nonmissing {v} from the largest', 'max(values) - min(values)'],
  ],
  ({ table, v }) => `d = pd.read_csv("/data/${table}.csv")\nvalues = d.${v}.dropna().tolist()`,
);

const pandasBasics = tableOps(
  'pandas-basics',
  'Pandas basics',
  'Inspect the grain and column types before applying a mask. Use nunique for entities and count for nonmissing observations. Prefer value_counts for label frequency and rank for order within a filtered set.',
  [
    ['Complete rows', 'count rows with nonmissing {v}', 'd.{v}.count()'],
    ['Below median', 'count rows strictly below the median {v}', '(d.{v} < d.{v}.median()).sum()'],
    ['Group labels', 'count distinct nonmissing {g} labels', 'd.{g}.nunique()'],
    ['Upper tail', 'find the mean of the ten largest nonmissing {v} values, counting ties as separate observations', 'd.{v}.nlargest(10).mean()'],
    ['Top label', 'return how often the most frequent nonmissing {g} label appears', 'd.{g}.value_counts().iloc[0]'],
    ['Dense rank peak', 'among rows with nonmissing {v}, count how many share the best dense rank of {v} (largest first)', '(d.{v}.rank(method="dense", ascending=False) == 1).sum()'],
    ['Aligned add', 'add each row {v} to the mean {v} of its {g}, using a group mean Series reindexed by the row {g} labels, and return the mean of that sum', 'aligned.mean()'],
  ],
  ({ table, v, g, name }) => {
    let setup = `d = pd.read_csv("/data/${table}.csv")`;
    if (name === 'Aligned add') {
      setup += `\nmeans = d.groupby("${g}")["${v}"].mean()\naligned = d["${v}"] + means.reindex(d["${g}"].values).to_numpy()`;
    }
    return setup;
  },
);

const pandasGroupby = tableOps(
  'pandas-groupby',
  'Grouped summaries',
  'A grouped reduction yields one row per key. A transform broadcasts each group statistic to the rows that contributed to it. Named aggregation and crosstab make multi-summary and cross-tabs explicit.',
  [
    ['Largest group', 'find the size of the largest {g} group', 'd.groupby("{g}").size().max()'],
    ['Median of averages', 'compute each {g} mean {v}, then return the median of those means', 'd.groupby("{g}").{v}.mean().median()'],
    ['Above peers', 'count rows above their own {g} mean {v}', '(d.{v} > d.groupby("{g}").{v}.transform("mean")).sum()'],
    ['Widest spread', 'return the largest within-{g} range of {v}', 'd.groupby("{g}").{v}.agg(lambda s: s.max()-s.min()).max()'],
    ['Named multi-agg', 'for each {g}, compute mean and count of {v} with named aggregation; return the largest mean among groups with at least five nonmissing {v}', 'summary.loc[summary.n >= 5, "avg"].max()'],
    ['Crosstab peak', 'build a crosstab of {g} versus whether {v} is at or above its overall median; return the largest cell count', 'pd.crosstab(d["{g}"], d["{v}"] >= d["{v}"].median()).to_numpy().max()'],
    ['Share of group', 'compute each row {v} as a share of its {g} total {v}; return the largest share', '(d["{v}"] / d.groupby("{g}")["{v}"].transform("sum")).max()'],
  ],
  ({ table, v, g, name }) => {
    let setup = `d = pd.read_csv("/data/${table}.csv")`;
    if (name === 'Named multi-agg') {
      setup += `\nsummary = d.groupby("${g}").agg(avg=("${v}", "mean"), n=("${v}", "count"))`;
    }
    return setup;
  },
);

const pandasMerge = tableOps(
  'pandas-merge-reshape',
  'Merge and reshape',
  'Check key uniqueness before joining. Joining a one-row-per-group lookup to many detail rows should not multiply the details. Use merge how=, concat to stack frames, and melt to move column labels into rows.',
  [
    ['Join a benchmark', 'join the median {v} by {g} back to each record and count records strictly above it', '(j.{v} > j.benchmark).sum()'],
    ['Benchmark gap', 'join the median {v} by {g} to each record and compute the mean absolute deviation from that lookup', '(j.{v}-j.benchmark).abs().mean()'],
    ['Pivot totals', 'pivot to one total {v} per {g}; return the largest total', 'd.pivot_table(index="{g}", values="{v}", aggfunc="sum").iloc[:,0].max()'],
    ['Pivot counts', 'pivot to a count of nonmissing {v} per {g}; return the smallest count', 'd.pivot_table(index="{g}", values="{v}", aggfunc="count").iloc[:,0].min()'],
    ['Left merge miss', 'build a {g}-level median lookup, drop the first {g} label from that lookup, left-merge it onto the detail rows, and count rows whose lookup value is missing', 'm.benchmark.isna().sum()'],
    ['Stack slices', 'vertically concatenate the first ten and last ten rows (ignoring the index) and return the resulting row count', 'len(pd.concat([d.iloc[:10], d.iloc[-10:]], ignore_index=True))'],
    ['Melt extremes', 'aggregate min and max {v} per {g} into a wide frame, melt the min/max columns into long form, and return the mean of the melted values', 'long["value"].mean()'],
  ],
  ({ table, v, g, name, i }) => {
    let setup = `d = pd.read_csv("/data/${table}.csv")`;
    if (i < 2) {
      setup += `\nlookup = d.groupby("${g}").${v}.median().rename("benchmark")\nj = d.join(lookup, on="${g}", validate="many_to_one")`;
    } else if (name === 'Left merge miss') {
      setup += `\nlookup = d.groupby("${g}")["${v}"].median().reset_index().rename(columns={"${v}": "benchmark"})\nfirst = lookup["${g}"].iloc[0]\nlookup = lookup.loc[lookup["${g}"] != first]\nm = d.merge(lookup, on="${g}", how="left")`;
    } else if (name === 'Melt extremes') {
      setup += `\nwide = d.groupby("${g}")["${v}"].agg(["min", "max"]).reset_index()\nlong = wide.melt(id_vars=["${g}"], value_vars=["min", "max"], var_name="stat", value_name="value")`;
    }
    return setup;
  },
);

const pandasWindows = tableOps(
  'pandas-windows',
  'Ordered windows',
  'A rolling window measures neighboring observations, so sort by a stable key first. Set the minimum observations explicitly when partial windows are meaningful.',
  [
    ['Peak rolling mean', 'sort by {k}, discard missing {v}, and find the maximum five-row rolling mean (full windows only)', 's.rolling(5).mean().max()'],
    ['Largest decline', 'sort by {k}, discard missing {v}, and return the minimum signed change from the previous row', 's.diff().min()'],
    ['Running highs', 'sort by {k}, discard missing {v}, and count rows equal to the running maximum, including the first', 's.eq(s.cummax()).sum()'],
    ['Ten-row volatility', 'sort by {k}, discard missing {v}, and find the greatest full ten-row sample standard deviation', 's.rolling(10).std().max()'],
    ['Partial windows', 'sort by {k}, discard missing {v}, and find the maximum three-row rolling mean allowing partial windows (min_periods=1)', 's.rolling(3, min_periods=1).mean().max()'],
  ],
  ({ table, v, k }) => `d = pd.read_csv("/data/${table}.csv")\ns = d.sort_values("${k}").${v}.dropna()`,
);

const numpyVectorization = tableOps(
  'numpy-vectorization',
  'NumPy vectorization',
  'A Boolean array represents a row-wise predicate. Reduce the mask to a count or share without iterating over rows. Prefer np.where and broadcasting over Python loops.',
  [
    ['Clip outliers', 'cap nonmissing {v} at its 90th percentile and report the resulting mean', 'np.minimum(a, np.quantile(a, .9)).mean()'],
    ['Standard score', 'report the largest population z-score for nonmissing {v}', '((a-a.mean())/a.std()).max()'],
    ['Middle half', 'count nonmissing {v} within the inclusive 25th to 75th percentile range using linear interpolation', 'np.count_nonzero((a>=np.quantile(a,.25)) & (a<=np.quantile(a,.75)))'],
    ['Squared deviations', 'compute the mean squared deviation of nonmissing {v} from the median', 'np.square(a-np.median(a)).mean()'],
    ['Where high', 'using np.where, replace nonmissing {v} below its median with 0 and values at or above the median with themselves; return the mean of the result', 'np.where(a >= np.median(a), a, 0.0).mean()'],
  ],
  ({ table, v }) => `import numpy as np\nd = pd.read_csv("/data/${table}.csv")\na = d.${v}.dropna().to_numpy()`,
);

const pythonStats = tableOps(
  'python-stats',
  'Statistical summaries',
  'Report a statistic together with the unit of observation. Sample dispersion uses n−1; the standard error of a mean scales with the square root of the sample size.',
  [
    ['Interquartile range', 'find the interquartile range of nonmissing {v} using linear interpolation', 'd.{v}.quantile(.75)-d.{v}.quantile(.25)'],
    ['Standard error', 'estimate the standard error of the mean {v} using sample standard deviation', 'd.{v}.sem()'],
    ['Relative dispersion', 'divide the sample standard deviation of {v} by its mean', 'd.{v}.std()/d.{v}.mean()'],
    ['Lower confidence bound', 'compute the lower bound of a normal-approximation 95% interval for mean {v}, using 1.96 standard errors', 'd.{v}.mean()-1.96*d.{v}.sem()'],
  ],
  ({ table }) => `d = pd.read_csv("/data/${table}.csv")`,
);

const pythonPlotting = lesson(
  'python-plotting',
  'Plotting with Python',
  'Choose an aggregation before choosing a mark. A category bar chart needs a single quantity per category; verify the plotted values separately from their styling.',
  tables.flatMap(([dataset, table, v, g]) => [
    ['Plot group medians', 'median'],
    ['Plot group totals', 'sum'],
    ['Plot group counts', 'count'],
    ['Plot group means', 'mean'],
  ].map(([name, agg]) => computation(
    dataset,
    `${name}: ${table}`,
    `Using \`${table}\`, make a bar plot of ${agg} ${v} by ${g}; return the tallest bar height.`,
    `import matplotlib.pyplot as plt\nd = pd.read_csv("/data/${table}.csv")\nseries = d.groupby("${g}").${v}.${agg}()\nax = series.plot.bar(ylabel="${v}")\nresult = float(max(bar.get_height() for bar in ax.patches))`,
    'Choose an aggregation before choosing a mark. A category bar chart needs a single quantity per category; verify the plotted values separately from their styling.',
  ))),
);

const dates = [
  ['interview', 'employees', 'hire_date'],
  ['interview', 'salary_history', 'valid_from'],
].flatMap(([dataset, table, col]) => [
  ['Weekend share', 'the fraction of rows dated Saturday or Sunday', '(dt.dt.dayofweek >= 5).mean()'],
  ['Peak hiring or change month', 'the maximum number of rows in any calendar year-month', 'dt.dt.to_period("M").value_counts().max()'],
  ['Calendar coverage', 'the number of elapsed whole days from the earliest to the latest date', '(dt.max()-dt.min()).days'],
  ['Active dates', 'the number of distinct calendar dates', 'dt.dt.normalize().nunique()'],
].map(([title, ask, expr]) => computation(
  dataset,
  `${title}: ${table}`,
  `Using ${table}.${col}, return ${ask}.`,
  `dt = pd.to_datetime(pd.read_csv("/data/${table}.csv").${col})\nresult = float(${expr})`,
  'Parse dates before extracting calendar fields.',
)));

const cleaningBase = [['interview', 'employees', 'manager_id', 'name'], ['interview', 'salary_history', 'valid_to', 'valid_from']].flatMap(([dataset, table, nullable, text]) => [
  ['Missing field', `count missing ${nullable} values`, `d.${nullable}.isna().sum()`],
  ['Complete subset', `count distinct ${text} among rows with nonmissing ${nullable}`, `d.dropna(subset=["${nullable}"]).${text}.nunique()`],
  ['Normalize labels', `trim and lowercase ${text} as text, then count distinct nonmissing values`, `d.${text}.astype("string").str.strip().str.lower().nunique()`],
  ['Deduplicate pairs', `count duplicate (${nullable}, ${text}) pairs beyond their first occurrence, treating repeated missing keys as equal`, `d.duplicated(["${nullable}", "${text}"]).sum()`],
].map(([title, ask, expr]) => computation(
  dataset,
  `${title}: ${table}`,
  `In ${table}, ${ask}.`,
  `d = pd.read_csv("/data/${table}.csv")\nresult = int(${expr})`,
  'Decide whether missing values should be dropped or treated as a group.',
)));

const cleaningNumeric = tables.flatMap(([dataset, table, v, g]) => [
  computation(
    dataset,
    `Group fillna: ${table}`,
    `Using \`${table}\`, fill missing ${v} with the median ${v} of the same ${g} (via transform), then report the mean of ${v}.`,
    `d = pd.read_csv("/data/${table}.csv")\nfilled = d["${v}"].fillna(d.groupby("${g}")["${v}"].transform("median"))\nresult = float(filled.mean())`,
    'Group-wise fill keeps segment structure that a global fill can erase.',
  ),
  computation(
    dataset,
    `Quantile bins: ${table}`,
    `Using \`${table}\`, drop missing ${v}, cut the remaining values into four quantile bins with qcut, and return how many rows fall in the highest bin.`,
    `d = pd.read_csv("/data/${table}.csv")\ns = d["${v}"].dropna()\nbins = pd.qcut(s, 4, labels=False, duplicates="drop")\nresult = float((bins == bins.max()).sum())`,
    'qcut builds equal-count bins; cut builds equal-width bins.',
  ),
  computation(
    dataset,
    `Dummy columns: ${table}`,
    `Using \`${table}\`, build indicator columns for ${g} with get_dummies (dtype=int) and return how many dummy columns were created.`,
    `d = pd.read_csv("/data/${table}.csv")\nresult = float(pd.get_dummies(d["${g}"], dtype=int).shape[1])`,
    'Indicator columns encode categories as 0/1 features for models and crosstabs.',
  ),
  computation(
    dataset,
    `Outlier fence: ${table}`,
    `Using \`${table}\`, keep rows whose nonmissing ${v} lies between the 5th and 95th percentiles inclusive, and return how many rows remain.`,
    `d = pd.read_csv("/data/${table}.csv")\ns = d["${v}"].dropna()\nlo, hi = s.quantile(0.05), s.quantile(0.95)\nresult = float(((s >= lo) & (s <= hi)).sum())`,
    'Quantile fences are a simple, explicit outlier filter—state the rule you used.',
  ),
]);

const cleaningRegex = [
  computation(
    'interview',
    'Regex digits: employees',
    'In `employees`, count rows whose name contains at least one digit (use the string accessor with a regular expression).',
    `d = pd.read_csv("/data/employees.csv")\nresult = int(d["name"].astype("string").str.contains(r"\\d", na=False).sum())`,
    'Prefer vectorized str.contains over per-row Python re searches on large frames.',
  ),
];

const timeseries = [
  computation(
    'interview',
    'Salary step: salary_history',
    'Using `salary_history`, sort by emp_id and valid_from, then count rows whose salary differs from the previous salary for the same emp_id (ignore the first row of each employee).',
    `d = pd.read_csv("/data/salary_history.csv")\nd["valid_from"] = pd.to_datetime(d["valid_from"])\nd = d.sort_values(["emp_id", "valid_from"])\nprev = d.groupby("emp_id")["salary"].shift()\nresult = float((d["salary"].ne(prev) & prev.notna()).sum())`,
    'Sort by entity and time before shift; the first observation in each group has no lag.',
  ),
  computation(
    'interview',
    'Largest raise: salary_history',
    'Using `salary_history`, sort by emp_id and valid_from, then return the largest positive salary increase versus the previous row for the same emp_id.',
    `d = pd.read_csv("/data/salary_history.csv")\nd["valid_from"] = pd.to_datetime(d["valid_from"])\nd = d.sort_values(["emp_id", "valid_from"])\ndelta = d["salary"] - d.groupby("emp_id")["salary"].shift()\nresult = float(delta.max())`,
    'diff/shift inside a group measures consecutive changes, not calendar gaps.',
  ),
  computation(
    'interview',
    'Busy login week: logins',
    'Using `logins`, parse login_date, set it as a sorted index, resample to calendar weeks starting Monday, and return the maximum weekly login count.',
    `d = pd.read_csv("/data/logins.csv", parse_dates=["login_date"])\nweekly = d.set_index("login_date").sort_index().resample("W-MON").size()\nresult = float(weekly.max())`,
    'resample needs a DatetimeIndex; pick a frequency that matches the reporting calendar.',
  ),
  computation(
    'interview',
    'Daily login mean: logins',
    'Using `logins`, parse login_date, resample to daily counts, and return the mean daily login count across days that appear in the index range (including zero-count days created by resample).',
    `d = pd.read_csv("/data/logins.csv", parse_dates=["login_date"])\ndaily = d.set_index("login_date").sort_index().resample("D").size()\nresult = float(daily.mean())`,
    'Downsampling to days fills the calendar so averages are not biased toward busy days only if you keep empty bins.',
  ),
  computation(
    'interview',
    'EWM peak: logins',
    'Using `logins`, build daily login counts, then return the maximum 7-span exponential weighted moving average of those daily counts (adjust=False).',
    `d = pd.read_csv("/data/logins.csv", parse_dates=["login_date"])\ndaily = d.set_index("login_date").sort_index().resample("D").size()\nresult = float(daily.ewm(span=7, adjust=False).mean().max())`,
    'EWM weights recent days more than a plain rolling mean of the same width.',
  ),
  computation(
    'interview',
    'UTC event days: events',
    'Using `events`, parse event_at with utc=True and return the number of distinct UTC calendar dates.',
    `dt = pd.to_datetime(pd.read_csv("/data/events.csv")["event_at"], utc=True)\nresult = float(dt.dt.floor("D").nunique())`,
    'Parse mixed offsets with utc=True (or stay consistently naive)—do not mix timezone-aware and naive timestamps.',
  ),
  computation(
    'interview',
    'Rolling vs EWM gap: logins',
    'Using `logins`, build daily login counts; compute a 7-day rolling mean (min_periods=1) and a 7-span EWM mean (adjust=False); return the mean absolute difference between those two series.',
    `d = pd.read_csv("/data/logins.csv", parse_dates=["login_date"])\ndaily = d.set_index("login_date").sort_index().resample("D").size()\nroll = daily.rolling(7, min_periods=1).mean()\newm = daily.ewm(span=7, adjust=False).mean()\nresult = float((roll - ewm).abs().mean())`,
    'When recent points matter more, EWM and rolling diverge; report which smoother you chose.',
  ),
  computation(
    'interview',
    'Month-end salary rows: salary_history',
    'Using `salary_history`, parse valid_from and return how many rows fall on the last calendar day of their month.',
    `d = pd.read_csv("/data/salary_history.csv", parse_dates=["valid_from"])\nidx = pd.DatetimeIndex(d["valid_from"])\nresult = float((idx.day == idx.days_in_month).sum())`,
    'Month-end filters need a true calendar period, not a fixed day-of-month assumption across months.',
  ),
];

export const python = [
  pythonCore,
  pandasBasics,
  lesson('pandas-cleaning', 'Cleaning messy tables', 'Distinguish missing fields from duplicate records. Choose a business key, define how missing keys participate in deduplication, and use fillna, bins, and indicators deliberately.', [...cleaningBase, ...cleaningNumeric, ...cleaningRegex]),
  pandasGroupby,
  pandasMerge,
  lesson('pandas-dates', 'Dates and calendars', 'Parse timestamps before extracting month or weekday. Keep the calendar year in monthly groups to avoid combining different years.', dates),
  pythonStats,
  pandasWindows,
  numpyVectorization,
  lesson('pandas-timeseries', 'Time series wrangling', 'Sort by entity and time before shift or diff. Resample to a stable calendar frequency; prefer EWM when recent points matter more; keep timezone handling consistent.', timeseries),
  pythonPlotting,
];

const prereqs = {
  'pandas-basics': ['python-core'],
  'pandas-cleaning': ['pandas-basics'],
  'pandas-groupby': ['pandas-cleaning'],
  'pandas-merge-reshape': ['pandas-groupby'],
  'pandas-dates': ['pandas-merge-reshape'],
  'python-stats': ['pandas-dates'],
  'pandas-windows': ['pandas-dates'],
  'numpy-vectorization': ['pandas-windows'],
  'pandas-timeseries': ['numpy-vectorization'],
  'python-plotting': ['pandas-timeseries'],
};
for (const s of python) {
  if (prereqs[s.slug]) s.prerequisites = prereqs[s.slug];
  s.tasks.forEach((t, i) => { t.id = numbered(`py-${s.slug}`, i); });
}
