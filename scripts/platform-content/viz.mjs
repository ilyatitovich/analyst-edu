import { cards, deck } from './decks.mjs';
import { lesson, mocks, numbered } from './fs-utils.mjs';

const sections=[
  ['chart-choice','Choose a chart','Start with the comparison: categories, trends, composition or association.',`
Category comparison|A buyer wants to compare totals across six unrelated categories.|Use bars with a common zero baseline.|Aligned length makes category magnitudes directly comparable.
Price relationship|What relationship exists between list price and unit sales for individual products?|Plot each product as a point in price-quantity space.|Paired quantitative observations expose association and outliers.
Part to whole|A report tracks each of three channels as a share of a fixed monthly total.|Use a 100% stacked display with the same category order each month.|A fixed total isolates composition rather than total volume.`,
  ['Category price','category','avg(price)::float','mean_price','items','bar'],['Orders by status','status','count(*)','orders','orders','bar']],
  ['encodings','Encode quantities','Position and length generally communicate quantities more precisely than area. Reserve categorical hues for labels without natural order.',`
Ordered colors|A heatmap encodes a nonnegative rate from low to high.|Use a sequential light-to-dark scale.|Ordered luminance provides a consistent visual ranking.
Reference midpoint|Map budget deviations above and below zero.|Use a diverging palette centered at zero.|Two directions from a meaningful midpoint distinguish surplus and deficit.
Redundant labels|A status chart is unreadable for people who cannot distinguish its colors.|Add labels or distinct shapes in addition to hue.|A second channel preserves the distinction without color perception.`,
  ['Products per category','category','count(*)','products','items','bar'],['Users by channel','acquisition_channel','count(*)','users','users','bar']],
  ['timeseries','Time series','Define the time bucket and whether it is complete. Sort by date and keep missing observations distinct from measured zeros.',`
Incomplete month|It is the second day of the current month; monthly totals appear to collapse.|Compare matching elapsed-day windows or label the month incomplete.|A partial exposure period produces less volume even at constant intensity.
Missing interval|A sensor was offline for two days.|Show a gap for the missing readings.|Interpolated or zero readings would invent evidence.
Seasonal signal|A daily order series swings predictably by weekday.|Compare like weekdays or add a seven-day smooth alongside raw data.|Weekly seasonality can mask the underlying direction.`,
  ['Order trend','ordered_at::date','count(*)','orders','orders','line'],['Signup trend','signup_at::date','count(*)','signups','users','line']],
  ['distributions','Distributions','A central estimate alone hides skew, multiple modes and tail risk. Choose comparable bins and sample units.',`
Tail delay|Median response time looks fine but the slowest requests drive complaints.|Show a high percentile and its time trend.|High percentiles describe poor experiences that a median can hide.
Unequal samples|Two histograms compare shape across cohorts with very different sizes.|Use identical bins and normalize area within cohort.|Raw bin counts mostly show cohort volume rather than distribution shape.
Two modes|A single average duration falls between two dense clusters.|Show a histogram with enough resolution to see both peaks.|Modes distinguish subpopulations that can share a misleading combined mean.`,
  ['Catalog price bands','floor(price/20)*20','count(*)','products','items','bar'],['Basket line sizes','quantity','count(*)','lines','order_items','bar']],
  ['dashboards','Dashboard design','Design the first screen around a concrete decision, its owner and the frequency at which action is possible.',`
Stale feed|Yesterday’s import failed but a KPI still looks plausible.|Display the last successful observation time near the KPI.|A visible freshness signal separates old values from a current steady state.
Triage view|Operators need to decide which backlog to handle first.|Rank actionable queues with both volume and age indicators.|Priority depends on impact and urgency, not just the largest total.
Summary to detail|Executives want a concise headline and analysts need context for anomalies.|Link summary metrics to filtered detail views.|Progressive disclosure preserves the overview without losing diagnostic evidence.`,
  ['Order status panel','status','count(distinct user_id)','buyers','orders','bar'],['Device volume panel','device','count(*)','sessions','sessions','bar']],
  ['storytelling','Data storytelling','State the finding, its uncertainty and the decision it supports. Distinguish an observed association from a causal claim.',`
Launch annotation|Conversion changed on the release date but no experiment was run.|Annotate the release and describe the observed association.|Timing alone cannot rule out competing causes.
Deciding headline|A presentation must help a manager choose whether to investigate returns.|Lead with the observed change in returns and the affected segment.|A decision-specific headline links evidence to the next action.
Unequal exposure|Visits increased after a region expanded its customer base.|Show per-customer visits beside total visits.|Absolute growth and intensity answer different questions.`,
  ['Acquisition mix','country','count(*)','signups','users','bar'],['Typical catalog price','category','percentile_cont(.5) within group (order by price)','median_price','items','bar']],
];
function chart([title,field,expr,y,table,mark]){
  const x=field.includes('::date')?'day':field.includes('floor')?'band_start':field;
  return {runtime:'sql',dataset:'ecommerce',dialects:['postgres'],title,code:`SELECT ${field} AS ${x}, (${expr})::double precision AS ${y}\nFROM ${table}\nGROUP BY 1\nORDER BY 1;`,
    prompt:`Build a ${mark} chart titled **${title}**. From \`${table}\`, group by \`${field}\` as \`${x}\`; compute \`${expr}\` as \`${y}\`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.`,
    chart:{mark,encodings:{x:{field:x},y:{field:y,type:'quantitative'}},title,require_title:true,check_data:true},check:{mode:'chart'}};
}
export const viz=sections.map(([key,title,desc,c,...charts],i)=>lesson(`viz-${key}`,title,desc,[...deck(cards(c),i<2?7:6),...charts.map(chart)]));
const interviewCards=[
  ['critique','Critique a graphic',`
Truncated bars|Two bars look three times different although the values differ by five percent.|Restore a zero baseline or use labeled points for a zoomed comparison.|Bars encode magnitude by length from their baseline.
Changing bins|A slide compares price histograms created with different bin widths.|Rebuild both with common bin edges.|Different bins can create apparent distribution changes.
Tiny denominators|A map highlights one district with 100% conversion from one visitor.|Surface the exposure counts and uncertainty.|Unstable estimates can look compelling in a color encoding.
Hidden missingness|A report quietly joins consecutive weeks across an outage.|Show the missing interval explicitly.|A continuous line implies support for measurements in the gap.`],
  ['choice','Defend a chart choice',`
Before and after|Compare the same stores before and after a merchandising change.|Connect paired store values or plot each store’s change.|Pairing preserves store identity across the two observations.
Many series|Twenty regional trends obscure each other in one plot.|Use small multiples with comparable scales.|Separated panels preserve trend shape without excessive overlap.
Uncertainty|A product leader wants to see precision around estimated lift.|Show point estimates with interval whiskers.|A range communicates sampling uncertainty without hiding the estimate.
Cumulative threshold|Support wants the share of requests resolved within any chosen time.|Plot an empirical cumulative distribution.|Each point gives the fraction at or below its threshold.`],
  ['dashboard','Dashboard interviews',`
Ambiguous KPI|Two teams disagree on what the active-user tile measures.|Publish the activity event, population and time-window contract.|A stable metric definition makes the figure reproducible.
Decision scope|A dashboard has dozens of unrelated tiles but no regular users.|Identify a recurring decision and remove tiles that cannot inform it.|Relevance depends on the action the audience can take.
Filter context|A filtered regional KPI is being compared to a global target without notice.|Display the active scope and apply a comparable target.|A target defined for a different population can mislead.
Incident ownership|A breached metric is visible but nobody acts.|Name the owner and link the drill-down for triage.|An alert is useful when someone can verify and respond.`],
];
export const vizInterview=interviewCards.map(([key,title,c])=>lesson(`viziv-${key}`,title,'Identify the decision and the interpretation a viewer could reasonably take away. Recommend a specific change and explain what it fixes.',deck(cards(c),10)));
const project={...chart(['Order health dashboard','status','count(*)','orders','orders','bar']),kind:'project',difficulty:4};
project.prompt='Operations needs an overview panel for its morning review. The manager wants to know which order statuses account for the most work. Count orders, not order lines: each order should appear exactly once.\n\n'+project.prompt+' Sort the query by orders descending so the results grid also works as a ranked drill-down.';
project.code=project.code.replace('ORDER BY 1;', 'ORDER BY orders DESC, status;');
vizInterview[2].tasks.push(project);
for(const s of vizInterview) s.tasks.forEach((t,i)=>t.id=numbered(s.slug,i));
vizInterview.push(lesson('viziv-mock','Visualization mocks','Use the timebox to defend each chart choice, critique its risks and explain the decision it informs.',mocks(2,[...vizInterview.map(s=>s.tasks.filter(t=>t.kind==='quiz').map(t=>t.id)),[project.id]],'Visualization interview',35)));
