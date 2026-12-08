import { cards, deck } from './decks.mjs';
import { lesson, mocks, numbered } from './fs-utils.mjs';

const chartChoiceCards = `
Category comparison|A buyer wants to compare totals across six unrelated categories.|Use bars with a common zero baseline.|Aligned length makes category magnitudes directly comparable.
Price relationship|What relationship exists between list price and unit sales for individual products?|Plot each product as a point in price-quantity space.|Paired quantitative observations expose association and outliers.
Part to whole|A report tracks each of three channels as a share of a fixed monthly total.|Use a 100% stacked display with the same category order each month.|A fixed total isolates composition rather than total volume.
Single takeaway|Leadership must remember one conversion rate from the readout.|Lead with large simple text for that number.|One number does not need a decorative pie or gauge.
Long labels|Category names are long phrases that wrap awkwardly under vertical bars.|Use a horizontal bar chart sorted by magnitude.|Left-to-right labels stay readable and eyes hit the name before the value.
Before after ranks|Compare last quarter versus this quarter across a dozen product lines.|Use a slopegraph or paired dots for each line.|Paired endpoints show change without a crowded grouped-bar forest.
Bridge flow|Headcount or revenue must show start, hires, exits, and ending balance.|Use a waterfall that adds and subtracts from the opening value.|The bridge makes the arithmetic of the change visible.
Avoid pie clutter|A slide shows a twenty-slice pie plus a dual-axis chart for magnitude comparison.|Prefer bars (or a table) and a single shared scale.|Many pie slices and dual axes make magnitudes hard to compare.
`;

const encodingsCards = `
Ordered colors|A heatmap encodes a nonnegative rate from low to high.|Use a sequential light-to-dark scale.|Ordered luminance provides a consistent visual ranking.
Reference midpoint|Map budget deviations above and below zero.|Use a diverging palette centered at zero.|Two directions from a meaningful midpoint distinguish surplus and deficit.
Redundant labels|A status chart is unreadable for people who cannot distinguish its colors.|Add labels or distinct shapes in addition to hue.|A second channel preserves the distinction without color perception.
`;

const focusCards = `
Proximity grouping|Axis labels and their related callouts feel unrelated across the slide.|Place related text next to the data it explains.|Proximity is read as belonging together.
Similarity cue|Several series share a meaning but use unrelated marker styles.|Reuse the same color or shape family for related series.|Similarity groups elements before the viewer reads the legend.
Enclosure callout|One annotated finding competes with the rest of the chart chrome.|Draw a light enclosure or band around the focal region.|Enclosure marks a subset without rewriting the whole chart.
Declutter chrome|Default borders, heavy gridlines, and a redundant legend fight the data.|Remove non-data ink and label series directly when feasible.|Less decoration leaves working memory for the signal.
Grey the rest|Eight product trends are equally bright so nothing stands out.|Grey the context series and accent only the focal series.|One preattentive contrast directs attention to the point.
Takeaway title|The chart title restates the axis names without a finding.|Write a title that states the takeaway the audience should remember.|Hierarchy puts the message first, then the evidence.
Annotation near evidence|A footnote at the bottom explains a spike the eye already left.|Annotate beside the relevant point or segment.|Affordances put explanation next to what it explains.
One emphasis|A slide uses bold, red, underlines, and icons on every series.|Choose a single primary emphasis channel for the main finding.|Multiple competing cues cancel each other out.
`;

const timeseriesCards = `
Incomplete month|It is the second day of the current month; monthly totals appear to collapse.|Compare matching elapsed-day windows or label the month incomplete.|A partial exposure period produces less volume even at constant intensity.
Missing interval|A sensor was offline for two days.|Show a gap for the missing readings.|Interpolated or zero readings would invent evidence.
Seasonal signal|A daily order series swings predictably by weekday.|Compare like weekdays or add a seven-day smooth alongside raw data.|Weekly seasonality can mask the underlying direction.
`;

const distributionsCards = `
Tail delay|Median response time looks fine but the slowest requests drive complaints.|Show a high percentile and its time trend.|High percentiles describe poor experiences that a median can hide.
Unequal samples|Two histograms compare shape across cohorts with very different sizes.|Use identical bins and normalize area within cohort.|Raw bin counts mostly show cohort volume rather than distribution shape.
Two modes|A single average duration falls between two dense clusters.|Show a histogram with enough resolution to see both peaks.|Modes distinguish subpopulations that can share a misleading combined mean.
`;

const dashboardsCards = `
Stale feed|Yesterday’s import failed but a KPI still looks plausible.|Display the last successful observation time near the KPI.|A visible freshness signal separates old values from a current steady state.
Triage view|Operators need to decide which backlog to handle first.|Rank actionable queues with both volume and age indicators.|Priority depends on impact and urgency, not just the largest total.
Summary to detail|Executives want a concise headline and analysts need context for anomalies.|Link summary metrics to filtered detail views.|Progressive disclosure preserves the overview without losing diagnostic evidence.
`;

const storytellingCards = `
Launch annotation|Conversion changed on the release date but no experiment was run.|Annotate the release and describe the observed association.|Timing alone cannot rule out competing causes.
Deciding headline|A presentation must help a manager choose whether to investigate returns.|Lead with the observed change in returns and the affected segment.|A decision-specific headline links evidence to the next action.
Unequal exposure|Visits increased after a region expanded its customer base.|Show per-customer visits beside total visits.|Absolute growth and intensity answer different questions.
Exploratory dump|An analyst wants to show every cut explored during analysis.|Keep exploration private and present only the explanatory findings.|Audiences need the pearls, not every oyster opened.
Audience action|Charts are drafted before anyone names who decides what.|Clarify the decision maker and the action you want before choosing a visual.|Who and what come before how to chart.
Big Idea|A deck has many charts but no single sentence the room can repeat.|Write one Big Idea sentence that states the point and the stake.|A crisp Big Idea anchors the rest of the story.
Narrative arc|A readout lists facts without saying what happens if nothing changes.|Structure context, the cost of inaction, then the recommended ask.|Beginning, tension, and resolution make the decision memorable.
Live versus written|The same dense annotated chart is used for a live talk and a leave-behind.|Progressively reveal in the talk; pack annotations into the written version.|Mechanism changes how much to show at once.
`;

function chart([title, field, expr, y, table, mark]) {
  const x = field.includes('::date') ? 'day' : field.includes('floor') ? 'band_start' : field;
  return {
    runtime: 'sql',
    dataset: 'ecommerce',
    dialects: ['postgres'],
    title,
    code: `SELECT ${field} AS ${x}, (${expr})::double precision AS ${y}\nFROM ${table}\nGROUP BY 1\nORDER BY 1;`,
    prompt: `Build a ${mark} chart titled **${title}**. From \`${table}\`, group by \`${field}\` as \`${x}\`; compute \`${expr}\` as \`${y}\`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.`,
    chart: { mark, encodings: { x: { field: x }, y: { field: y, type: 'quantitative' } }, title, require_title: true, check_data: true },
    check: { mode: 'chart' },
  };
}

const sections = [
  [
    'chart-choice',
    'Choose a chart',
    'Start with the comparison: categories, trends, composition or association. Prefer bars, slopegraphs, and bridges over pies, 3D, and dual axes when magnitudes matter.',
    chartChoiceCards,
    [
      ['Category price', 'category', 'avg(price)::float', 'mean_price', 'items', 'bar'],
      ['Orders by status', 'status', 'count(*)', 'orders', 'orders', 'bar'],
    ],
  ],
  [
    'encodings',
    'Encode quantities',
    'Position and length generally communicate quantities more precisely than area. Reserve categorical hues for labels without natural order.',
    encodingsCards,
    [
      ['Products per category', 'category', 'count(*)', 'products', 'items', 'bar'],
      ['Users by channel', 'acquisition_channel', 'count(*)', 'users', 'users', 'bar'],
    ],
  ],
  [
    'focus',
    'Focus attention',
    'Remove clutter, use Gestalt grouping, and apply one clear preattentive emphasis so the takeaway is seen first.',
    focusCards,
    [
      ['Category volume focus', 'category', 'count(*)', 'items', 'items', 'bar'],
      ['Status attention panel', 'status', 'count(*)', 'orders', 'orders', 'bar'],
    ],
  ],
  [
    'timeseries',
    'Time series',
    'Define the time bucket and whether it is complete. Sort by date and keep missing observations distinct from measured zeros.',
    timeseriesCards,
    [
      ['Order trend', 'ordered_at::date', 'count(*)', 'orders', 'orders', 'line'],
      ['Signup trend', 'signup_at::date', 'count(*)', 'signups', 'users', 'line'],
    ],
  ],
  [
    'distributions',
    'Distributions',
    'A central estimate alone hides skew, multiple modes and tail risk. Choose comparable bins and sample units.',
    distributionsCards,
    [
      ['Catalog price bands', 'floor(price/20)*20', 'count(*)', 'products', 'items', 'bar'],
      ['Basket line sizes', 'quantity', 'count(*)', 'lines', 'order_items', 'bar'],
    ],
  ],
  [
    'dashboards',
    'Dashboard design',
    'Design the first screen around a concrete decision, its owner and the frequency at which action is possible.',
    dashboardsCards,
    [
      ['Order status panel', 'status', 'count(distinct user_id)', 'buyers', 'orders', 'bar'],
      ['Device volume panel', 'device', 'count(*)', 'sessions', 'sessions', 'bar'],
    ],
  ],
  [
    'storytelling',
    'Data storytelling',
    'Clarify audience and action, lead with a Big Idea, and structure context, tension, and ask. Distinguish association from causation and match density to live versus written delivery.',
    storytellingCards,
    [
      ['Acquisition mix', 'country', 'count(*)', 'signups', 'users', 'bar'],
      ['Typical catalog price', 'category', 'percentile_cont(.5) within group (order by price)', 'median_price', 'items', 'bar'],
    ],
  ],
];

export const viz = sections.map(([key, title, desc, cardText, charts]) => {
  const parsed = cards(cardText);
  const quizCount = Math.min(12, 3 * parsed.length);
  return lesson(`viz-${key}`, title, desc, [...deck(parsed, quizCount), ...charts.map(chart)]);
});

const interviewCards = [
  [
    'critique',
    'Critique a graphic',
    `
Truncated bars|Two bars look three times different although the values differ by five percent.|Restore a zero baseline or use labeled points for a zoomed comparison.|Bars encode magnitude by length from their baseline.
Changing bins|A slide compares price histograms created with different bin widths.|Rebuild both with common bin edges.|Different bins can create apparent distribution changes.
Tiny denominators|A map highlights one district with 100% conversion from one visitor.|Surface the exposure counts and uncertainty.|Unstable estimates can look compelling in a color encoding.
Hidden missingness|A report quietly joins consecutive weeks across an outage.|Show the missing interval explicitly.|A continuous line implies support for measurements in the gap.
Spaghetti lines|Twelve regional trends share one plot in matching bright colors.|Highlight one series or switch to small multiples.|Equal emphasis turns every line into noise.
Pie overload|A pie with many similar slices is used to compare magnitudes.|Replace it with a sorted bar chart.|Aligned length beats angle for precise comparison.
Missing takeaway|A polished chart has no title beyond the metric name.|Add a takeaway title that states the finding.|Viewers should know the point before decoding axes.
`,
  ],
  [
    'choice',
    'Defend a chart choice',
    `
Before and after|Compare the same stores before and after a merchandising change.|Connect paired store values or plot each store’s change.|Pairing preserves store identity across the two observations.
Many series|Twenty regional trends obscure each other in one plot.|Use small multiples with comparable scales.|Separated panels preserve trend shape without excessive overlap.
Uncertainty|A product leader wants to see precision around estimated lift.|Show point estimates with interval whiskers.|A range communicates sampling uncertainty without hiding the estimate.
Cumulative threshold|Support wants the share of requests resolved within any chosen time.|Plot an empirical cumulative distribution.|Each point gives the fraction at or below its threshold.
Dual axis trap|Sales dollars and conversion rate share one chart with two y-axes.|Split into two charts or index both series.|Dual axes invite false slope comparisons.
`,
  ],
  [
    'dashboard',
    'Dashboard interviews',
    `
Ambiguous KPI|Two teams disagree on what the active-user tile measures.|Publish the activity event, population and time-window contract.|A stable metric definition makes the figure reproducible.
Decision scope|A dashboard has dozens of unrelated tiles but no regular users.|Identify a recurring decision and remove tiles that cannot inform it.|Relevance depends on the action the audience can take.
Filter context|A filtered regional KPI is being compared to a global target without notice.|Display the active scope and apply a comparable target.|A target defined for a different population can mislead.
Incident ownership|A breached metric is visible but nobody acts.|Name the owner and link the drill-down for triage.|An alert is useful when someone can verify and respond.
`,
  ],
];

export const vizInterview = interviewCards.map(([key, title, c]) =>
  lesson(`viziv-${key}`, title, 'Identify the decision and the interpretation a viewer could reasonably take away. Recommend a specific change and explain what it fixes.', deck(cards(c), Math.min(12, 3 * cards(c).length))),
);

const project = {
  ...chart(['Order health dashboard', 'status', 'count(*)', 'orders', 'orders', 'bar']),
  kind: 'project',
  difficulty: 4,
};
project.prompt =
  'Operations needs an overview panel for its morning review. The manager wants to know which order statuses account for the most work. Count orders, not order lines: each order should appear exactly once.\n\n' +
  project.prompt +
  ' Sort the query by orders descending so the results grid also works as a ranked drill-down.';
project.code = project.code.replace('ORDER BY 1;', 'ORDER BY orders DESC, status;');
vizInterview[2].tasks.push(project);
for (const s of vizInterview) s.tasks.forEach((t, i) => (t.id = numbered(s.slug, i)));
vizInterview.push(
  lesson(
    'viziv-mock',
    'Visualization mocks',
    'Use the timebox to defend each chart choice, critique its risks and explain the decision it informs.',
    mocks(2, [...vizInterview.map((s) => s.tasks.filter((t) => t.kind === 'quiz').map((t) => t.id)), [project.id]], 'Visualization interview', 35),
  ),
);
