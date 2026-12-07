import { cards, deck } from './decks.mjs';
import { lesson, mocks, numbered, quiz } from './fs-utils.mjs';
import { computation } from './python.mjs';

// Each decision has a domain-specific competency used by the career path.
const bank={
product:`
Activation event|Signup volume is stable but fewer people see product value.|Measure completion of a first value-delivering action.|Registration alone does not demonstrate that a user experienced value.
Retention maturity|The latest weekly cohort has zero week-four returns.|Exclude users without four full weeks of observation.|Immature cohorts cannot yet qualify as retained.
Funnel ordering|A checkout report counts purchases before cart creation.|Require the events to occur in the defined order per user.|Unordered events do not describe progression through a journey.
Engagement intensity|Daily actives grew when paid acquisition doubled.|Compare engagement within stable acquisition cohorts.|A change in the population mix can move headline engagement.
North star|Leadership proposes maximizing notifications sent.|Choose a measure tied to delivered user value.|Message volume can rise while the user experience worsens.
Countermetric|A streak feature increases opens but generates complaints.|Track complaints or opt-outs as guardrails.|Engagement alone misses adverse user outcomes.
Experiment unit|A shared workspace exposes colleagues to one another’s settings.|Assign and analyze at the workspace level.|Individual assignment can spill treatment into control.
Adoption breadth|Ten power users generate most feature events.|Measure distinct eligible users adopting the feature.|Event volume conflates reach with intensity.
Churn definition|A monthly subscription can be paused or cancelled.|Define the effective churn event and measurement date.|A pause and a terminated contract need not imply the same loss.
Opportunity sizing|A friction point affects a small but high-value segment.|Combine affected reach with plausible incremental value.|Raw complaint counts cannot quantify the expected impact.
Feedback selection|Only highly engaged users answered the redesign survey.|Compare respondents with the eligible user population.|Voluntary responses need not represent marginal or churned users.
Launch diagnosis|A conversion drop starts exactly with a tracking release.|Reconcile events against server-side completions.|A telemetry break can mimic a product regression.
Frequency choice|A travel product is naturally used once a quarter.|Measure return over a window matched to the usage cycle.|Daily return penalizes normal infrequent use.
Rollout decision|A feature lifts conversion but the interval includes meaningful harm.|Evaluate the interval against the decision threshold.|A positive point estimate can hide downside risk.`,
bi:`
Metric contract|Two boards disagree on the meaning of revenue.|Write the inclusion, timing and currency rules once.|Shared definitions make calculated metrics comparable.
Dimensional grain|Order lines and order totals coexist in one report.|Document the row grain and aggregate each measure at its native grain.|Repeated order totals inflate sums after line-level expansion.
Snapshot stock|A balance is stored at each month end.|Use an appropriate point-in-time balance across months.|Adding stock balances over time is not a valid flow.
Slow dimension|Historical regional sales must reflect the region at sale time.|Join to the dimension version valid on the sale date.|Current attributes can rewrite historical group membership.
Freshness|A dashboard appears unchanged after a missed load.|Show the last complete source watermark.|A successful render is not evidence that current data arrived.
Drill-through|A summary shows an unexpected decline in one district.|Pass the selected district and date context to detail.|Consistent filters preserve the meaning of the anomaly.
Metric denominator|A district with two visits shows perfect conversion.|Show numerator and denominator alongside the rate.|Small exposure produces unstable rates.
Row access|Regional managers should only see their own transactions.|Apply source-enforced row-level access rules.|Hidden tabs or visual filters do not enforce permissions.
Dashboard purpose|Stakeholders request twenty unrelated visualizations.|Identify the decision owner and decision cadence.|The reporting design should support a repeatable action.
Calendar logic|Finance compares a 53-week year with a 52-week year.|Align the comparison to like fiscal periods.|Mismatched period lengths distort year-over-year totals.
Blend rates|An executive needs total conversion across stores.|Divide summed successes by summed opportunities.|An unweighted average of store rates ignores store size.
Totals reconciliation|A migrated report differs from the ledger.|Reconcile by period and source category before changing visuals.|Breaking a discrepancy into comparable slices locates the difference.
Accessibility|Red and green are the only status cues.|Add text or shape labels to state indicators.|Redundant cues retain meaning independent of color vision.
Cache validity|Cached results can outlive a revised source partition.|Invalidate affected aggregates after corrected data arrives.|A fresh query time does not fix a stale cached aggregate.`,
data:`
Primary key|A dimension advertised as one row per account starts duplicating joins.|Test account-key uniqueness before publishing.|A key contract protects downstream join cardinality.
Late facts|Events routinely arrive two days late.|Reprocess a bounded lookback keyed by event identity.|An ingestion-time watermark alone can miss delayed event-time partitions.
Idempotency|Retrying an import doubles event counts.|Upsert or deduplicate by a stable event identifier.|Retries should reproduce the same logical facts.
Null policy|Unknown prices are currently replaced by zero.|Preserve unknown values unless a zero is semantically justified.|Zero is an observed amount, not the absence of one.
Schema drift|A producer changes an amount from cents to dollars.|Validate units and version the data contract.|A compatible physical type can conceal a breaking semantic change.
Lineage|A source attribute will be deprecated.|Identify its downstream consumers and transformations.|Lineage reveals which derived products depend on the field.
Completeness|Raw row count is healthy but one partition is absent.|Check expected partitions individually.|A busy partition can mask a missing one in totals.
Referential integrity|Events refer to accounts outside the account dimension.|Count unmatched keys using a left join or anti-join.|An inner join silently drops orphaned facts.
Backfill|A correction applies to an entire historical quarter.|Replay affected partitions and reconcile resulting totals.|Fixing only new arrivals leaves historical outputs inconsistent.
Sampling grain|A random event sample overrepresents power users.|Sample at the user level for a user-level question.|High-frequency users contribute more event rows.
Timestamp semantics|Local timestamps repeat during daylight-saving transitions.|Retain offsets and normalize event instants.|Wall-clock strings alone cannot disambiguate repeated times.
Distribution shift|A numeric field passes type checks but its scale changes abruptly.|Monitor quantiles against a comparable baseline.|Valid types do not guarantee stable statistical meaning.
Privacy minimization|A report needs counts, not customer addresses.|Publish aggregated data without the unused identifiers.|Removing unnecessary personal fields reduces exposure.
Reproducibility|A past report changes every time it is rebuilt.|Pin the input snapshot and transformation version.|Both data and code revisions can change the result.`,
marketing:`
Incrementality|A retargeting campaign claims credit for almost every returning buyer.|Estimate incremental conversions with a credible holdout.|Attributed conversions include purchases that would have happened anyway.
Blended CAC|A channel mix shift raises average acquisition cost.|Separate channel efficiency from the mix of new customers.|The blended average can change with constant channel-level performance.
Attribution window|Two sources credit the same conversion under different windows.|Align attribution windows before comparing claims.|Longer windows create more opportunities to claim a conversion.
Reach|Impressions rise without reaching new people.|Track deduplicated reach and frequency.|Impressions combine audience size with repeated delivery.
Budget allocation|An established channel has a strong historical average return.|Estimate marginal return on the next budget increment.|Average performance does not capture saturation at the margin.
ROAS versus profit|Campaign revenue exceeds ad spend but returns are frequent.|Compare incremental contribution after variable costs to spend.|Revenue return ignores the costs of fulfilling and reversing sales.
Keyword intent|Branded search converts better than generic prospecting.|Compare campaigns within comparable intent segments.|Existing brand demand can explain apparent efficiency.
Cross-device identity|Some purchasers discover on mobile and complete on desktop.|State the identity and deduplication assumptions.|Device IDs do not necessarily represent distinct people.
Creative fatigue|Frequency rises while click-through rate falls for a stable audience.|Test refreshed creative against the existing version.|Repeated exposure can erode response even at fixed audience composition.
Lagged conversion|Yesterday’s ad cohorts show exceptionally low purchases.|Wait for or model the usual conversion delay.|Recent cohorts have had less time to convert.
Lead quality|Cost per lead falls while qualified pipeline shrinks.|Track qualified opportunities per marketing dollar.|Cheaper raw leads need not create more saleable opportunities.
Channel overlap|Multiple platforms report the same last purchase.|Reconcile claims against distinct first-party purchases.|Platform-level attribution totals are not additive.
Seasonal campaign|Sales rose during a promotion held over a holiday.|Compare with a credible contemporaneous counterfactual.|Seasonal demand can increase sales even without the promotion.
Delivery funnel|Click volume is healthy but landing-page sessions collapse.|Check click-to-load rate and redirects.|The gap occurs between ad interaction and a usable site visit.`,
financial:`
Accrual timing|Customers pay annually for a service delivered monthly.|Recognize revenue over the service period when appropriate.|Cash receipt and delivery of earned service occur on different schedules.
Gross margin|Revenue increases while fulfillment costs increase faster.|Compare gross profit as a fraction of revenue.|Revenue growth alone cannot show unit profitability.
Budget variance|Actual expenses exceed plan during higher-than-planned production.|Separate volume effects from rate and efficiency effects.|A static budget mixes activity changes with operating performance.
Cash runway|A loss-making business expects to continue spending cash monthly.|Divide available unrestricted cash by expected monthly net burn.|Runway concerns cash depletion, not accounting loss alone.
Working capital|Sales rise but customers take longer to pay.|Review receivables aging and collection periods.|Longer collections can absorb cash while recognized sales rise.
FX impact|Revenue is reported in a different currency from customer contracts.|Provide a constant-currency bridge.|Exchange-rate changes can alter reported growth without changed local sales.
One-time charges|A large exceptional cost obscures the ongoing expense base.|Reconcile reported profit to a clearly labeled adjusted measure.|Transparent adjustments preserve comparability without hiding actual costs.
Balance check|A journal import passes row counts but its trial balance is wrong.|Reconcile debits and credits by posting batch.|Balanced postings are a structural ledger invariant.
Liquidity|Assets exceed liabilities but many assets cannot be sold quickly.|Review near-term cash and obligations by maturity.|Solvency does not guarantee ability to meet imminent payments.
Discounting|Two projects have equal undiscounted receipts on different dates.|Compare discounted cash flows using consistent assumptions.|Earlier and later cash flows have different present values.
Sensitivity|A forecast depends on uncertain gross margin and demand.|Vary both assumptions across plausible ranges.|Scenario analysis reveals which assumptions drive financial exposure.
Contribution|A product covers direct variable costs but not allocated overhead.|Calculate contribution margin separately from fully allocated profit.|Allocation rules can mask the incremental economics of one more sale.
Reconciliation|The bank statement and ledger disagree at month end.|Identify deposits in transit and outstanding payments.|Timing items can explain a cash difference without a posting error.
Forecast accuracy|Positive and negative forecast errors cancel in the total.|Track absolute error as well as signed bias.|Offsetting errors can hide large misses in individual periods.`,
};
export const roleNames={product:'Product',bi:'Business intelligence',data:'Data',marketing:'Marketing',financial:'Financial'};
export const focus={product:'product-sense',bi:'business-intelligence',data:'data-quality',marketing:'marketing-analytics',financial:'financial-analysis'};
// Scenarios ask for a decision-ready number, followed by its interpretation.
const scenarios={
product:[
  ['Activation','new signups','completed their first project','activation rate'],['Retention','eligible prior-week users','returned this week','retention rate'],
  ['Funnel','checkout starters','finished checkout','completion rate'],['Feature reach','eligible accounts','adopted the feature','adoption rate']],
bi:[
  ['Report adoption','licensed analysts','opened the new dashboard','adoption rate'],['Freshness','scheduled loads','finished by the deadline','on-time rate'],
  ['Drill-down','reviewed summary rows','reconciled to detail','reconciliation rate'],['Quality gate','published KPIs','have signed definitions','contract coverage']],
data:[
  ['Key integrity','event rows','matched a dimension key','match rate'],['Completeness','expected partitions','arrived before cutoff','completeness rate'],
  ['Reliability','pipeline runs','completed successfully','success rate'],['Lineage','critical fields','have documented lineage','lineage coverage']],
marketing:[
  ['Campaign response','delivered emails','produced a unique click','unique click rate'],['Lead conversion','qualified leads','became customers','close rate'],
  ['Landing page','unique ad clickers','reached the landing page','arrival rate'],['Incrementality','exposed customers','made a purchase','purchase rate']],
financial:[
  ['Receivables','invoices due','were paid on time','on-time collection rate'],['Budget control','cost centers','stayed within budget','budget compliance rate'],
  ['Cash forecast','forecast periods','finished inside the cash band','forecast coverage rate'],['Close cycle','required journal batches','were reconciled by cutoff','close completion rate']],
};
const takeHome={
  product:['ecommerce','items','Catalog reach','What fraction of distinct catalog items are active?','d.is_active.astype(str).str.lower().isin(["true","t","1"]).mean()'],
  bi:['interview','scores','Assessment coverage','How many distinct students have scores for more than one subject?','d.groupby("student_id").subject.nunique().gt(1).sum()'],
  data:['interview','employees','Management data quality','What share of employee records has no manager ID? Explain why that is not necessarily an error.','d.manager_id.isna().mean()'],
  marketing:['interview','customers','Geographic targeting','What share of registered customers comes from the two largest countries by customer count?','d.country.value_counts().nlargest(2).sum()/len(d)'],
  financial:['interview','employees','Payroll concentration','What share of total salary belongs to the ten highest paid employees?','d.salary.nlargest(10).sum()/d.salary.sum()'],
};
export const roles=Object.keys(bank).map(role=>{
  const c=cards(bank[role]), slug=`role-${role}`, tasks=deck(c,40);
  for(let i=0;i<8;i++){
    const [label,unit,event,metric]=scenarios[role][i%4];
    const n=200+100*(i%4), a= (i<4?12:35)+(i%4)*4,b=a+5;
    const title=`${label} case: ${i<4?'measure the rate':'compare periods'}`;
    const stem=`In period A, ${n*a/100} of ${n} ${unit} ${event}. In B, ${n*b/100} of ${n} ${unit} ${event}.`;
    const t=i<4?quiz(title,`${stem} What is the period B ${metric}?`,`${b}%`,[`${a}%`,'5%',`${100-b}%`],`Divide period B successes by eligible units: ${n*b/100}/${n} = ${b}%.`):
      quiz(title,`${stem} What is the absolute change in ${metric} from A to B, in percentage points?`,'+5 points',['−5 points',`+${b} points`,`+${(500/a).toFixed(1)} points`],`${b}% − ${a}% = +5 percentage points. Relative growth uses a different denominator.`);
    t.tags=['case'];tasks.push(t);
  }
  tasks.forEach((t,i)=>{t.id=numbered(`${slug}-${i<40?'quiz':'case'}`,i<40?i:i-40);t.competencies=[focus[role],...(i>=40?['statistics']:[])];});
  const groups=[tasks.slice(0,13),tasks.slice(13,26),tasks.slice(26,40),tasks.slice(40,44),tasks.slice(44)].map(g=>g.map(t=>t.id));
  tasks.push(...mocks(2,groups,`${roleNames[role]} analyst mock`,40).map((t,i)=>({...t,id:numbered(`${slug}-mock`,i)})));
  const [ds,table,label,ask,expr]=takeHome[role];
  tasks.push({...computation(ds,`${label}: notebook take-home`,`${ask} Use ${table}. Add a markdown readout naming the population, one limitation and one recommended follow-up.`,`d = pd.read_csv("/data/${table}.csv")\nresult = float(${expr})`,'Write down your denominator before calculating the metric.'),
    id:`${slug}-nb-001`,kind:'notebook',tags:['take-home'],difficulty:4,competencies:[focus[role],'python'],
    notebook:[{id:'brief',type:'markdown',source:`## ${label}\n${ask}`},{id:'analysis',type:'python',source:`import pandas as pd\nd = pd.read_csv("/data/${table}.csv")\n# Assign your calculation to result.`},{id:'readout',type:'markdown',source:'## Decision memo\nPopulation:\n\nFinding:\n\nLimitation and follow-up:'}]});
  return lesson(slug,`${roleNames[role]} analyst`,`${c[0][1]} ${c[0][2]} ${c[0][3]} Apply the same discipline to the other decisions in this role: identify the business unit, choose a comparable denominator and name the decision owner.`,tasks,{dir:role,roles:[role],competencies:[focus[role]]});
});
