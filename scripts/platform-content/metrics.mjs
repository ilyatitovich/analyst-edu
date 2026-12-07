// slug | title | definition | formula. Families form navigable two-way links.
const groups=[
['marketing','marketing',['marketing','product'],`
marketing_efficiency|Marketing efficiency ratio|Recognized revenue per unit of marketing spend over the same period.|recognized revenue / marketing spend
return_on_ad_spend|Return on ad spend|Revenue attributed to advertising per unit of media spend.|attributed ad revenue / media spend
incremental_roas|Incremental ROAS|Causal incremental revenue per additional unit of advertising spend.|estimated incremental revenue / incremental advertising spend
acquisition_cost|Customer acquisition cost|Acquisition expense per new customer acquired within the defined scope.|acquisition expense / new customers
cost_per_lead|Cost per lead|Spend per distinct lead meeting the stated lead definition.|campaign spend / distinct new leads
cost_per_click|Cost per click|Media cost for each measured ad click.|media spend / ad clicks
cost_per_mille|Cost per thousand impressions|Cost to serve a thousand recorded ad impressions.|1000 × media spend / impressions
cost_per_qualified_lead|Cost per qualified lead|Acquisition expense per lead accepted under the qualification rules.|lead acquisition spend / qualified leads`],
['marketing','marketing',['marketing'],`
campaign_reach|Campaign reach|Distinct people receiving at least one impression in the campaign window.|count distinct exposed people
impression_frequency|Average impression frequency|Mean number of impressions per person reached.|impressions / campaign reach
ad_click_rate|Ad click-through rate|Clicks generated per served ad impression.|ad clicks / served impressions
landing_arrival_rate|Landing arrival rate|Share of distinct clickers whose landing page loaded successfully.|unique clickers with a loaded landing / unique clickers
lead_to_customer|Lead-to-customer rate|Fraction of a mature lead cohort becoming customers within the conversion window.|converted leads / eligible leads
email_delivery_rate|Email delivery rate|Fraction of sent messages accepted by recipient servers.|delivered messages / sent messages
email_unsubscribe_rate|Email unsubscribe rate|Distinct recipients unsubscribing per delivered recipient in one send.|unsubscribing recipients / delivered recipients
viewable_impression_rate|Viewable impression rate|Share of measurable impressions meeting the stated viewability standard.|viewable impressions / measurable impressions
qualified_lead_rate|Qualified lead rate|Share of assessed leads meeting the qualification criteria.|qualified leads / assessed leads`],
['finance','finance',['financial','bi'],`
operating_margin|Operating margin|Operating income earned per unit of recognized net revenue.|operating income / net revenue
gross_profit|Gross profit|Recognized net revenue left after cost of goods sold.|net revenue − cost of goods sold
gross_margin|Gross margin|Share of net revenue remaining after cost of goods sold.|gross profit / net revenue
contribution_margin|Contribution margin ratio|Share of sales remaining after variable costs.|(net sales − variable costs) / net sales
operating_expense_ratio|Operating expense ratio|Operating expenses excluding cost of goods sold per unit of net revenue.|operating expenses / net revenue
net_profit_margin|Net profit margin|Share of net revenue remaining after interest, taxes and other expenses.|net income / net revenue
budget_variance|Expense budget variance|Signed difference between actual and budgeted expense; positive means overspend.|actual expense − budgeted expense
forecast_absolute_error|Mean absolute forecast error|Typical magnitude of a period-level forecasting miss in original units.|mean(abs(actual − forecast))`],
['finance','finance',['financial'],`
cash_conversion_cycle|Cash conversion cycle|Days of operating investment between paying suppliers and collecting from customers.|inventory days + receivable days − payable days
receivable_days|Days sales outstanding|Average receivables expressed as days of net credit sales.|average accounts receivable / net credit sales × period days
inventory_days|Days inventory outstanding|Average inventory expressed as days of cost of goods sold.|average inventory / cost of goods sold × period days
payable_days|Days payable outstanding|Average payables expressed as days of credit purchases.|average accounts payable / credit purchases × period days
net_working_capital|Net working capital|Net short-term resources available after current obligations.|current assets − current liabilities
current_ratio|Current ratio|Current assets available for each unit of current liabilities.|current assets / current liabilities
quick_ratio|Quick ratio|Liquid current assets per unit of current liabilities.|(cash + liquid securities + receivables) / current liabilities
free_cash_flow|Free cash flow|Operating cash available after capital expenditure in the period.|cash from operations − capital expenditures
cash_runway_months|Cash runway|Months of operation supported at the current positive monthly cash burn.|available unrestricted cash / average monthly net cash burn`],
['data_quality','ecommerce',['data','bi'],`
quality_rule_pass_rate|Quality rule pass rate|Fraction of scheduled evaluated quality checks that passed.|passed checks / evaluated checks
nonnull_rate|Required-field completeness|Fraction of evaluated rows with a nonmissing required value.|rows with a required value / evaluated rows
key_uniqueness_rate|Key uniqueness rate|Distinct nonnull keys per nonnull key occurrence.|distinct nonnull keys / nonnull key occurrences
orphan_key_rate|Orphan key rate|Share of nonnull fact foreign keys without a dimension match.|unmatched nonnull foreign key rows / nonnull foreign key rows
domain_validity_rate|Domain validity rate|Share of checked values in the declared allowed domain.|values in allowed domain / checked values
duplicate_row_rate|Duplicate row rate|Share of records beyond the first per declared business key.|(rows − distinct business keys) / rows
reconciliation_error|Reconciliation difference|Signed difference between target and source control totals over matched scope.|target control total − source control total
schema_conformance|Schema conformance rate|Fraction of received payloads satisfying the versioned schema.|conforming payloads / received payloads`],
['data_quality','saas',['data','bi'],`
pipeline_reliability|Pipeline reliability|Share of scheduled pipeline runs that deliver a valid output on time.|valid on-time runs / scheduled runs
freshness_lag|Freshness lag|Elapsed time between now and the most recent ingested event time.|current time − max(ingested event timestamp)
late_arrival_share|Late arrival share|Fraction of events received after their event-time lateness threshold.|late events / received events
partition_coverage|Partition coverage|Fraction of expected time partitions that arrived for the period.|received expected partitions / expected partitions
job_failure_rate|Job failure rate|Fraction of attempted logical jobs ending in failure after retries.|failed jobs / attempted jobs
recovery_time|Mean time to recovery|Average elapsed time to restore service after confirmed pipeline incidents.|sum(restoration time − incident start) / restored incidents
contract_coverage|Data contract coverage|Fraction of critical published datasets with a current approved contract.|contracted critical datasets / critical datasets
lineage_coverage|Lineage coverage|Fraction of critical columns traceable to an identified source.|traced critical columns / critical columns`],
['product','ecommerce',['product','marketing'],`
onboarding_completion|Onboarding completion rate|Share of onboarding starters finishing the required sequence within the allowed time.|eligible finishers / onboarding starters
time_to_value|Time to first value|Median elapsed time to first value among users who reach it in the chosen window.|median(first value time − signup time)
first_session_activation|First-session activation rate|Share of new users reaching a value event in their first session.|users activated in first session / new users with a session
step_conversion|Funnel step conversion|Fraction of users at one stage reaching the next stage in order.|users reaching next stage / users entering current stage
checkout_abandonment|Checkout abandonment rate|Share of mature checkout starts not followed by a purchase inside the window.|unconverted checkout starts / eligible checkout starts
feature_adoption|Feature adoption rate|Share of eligible accounts using a target feature during the window.|eligible accounts using feature / eligible accounts
adoption_depth|Feature adoption depth|Mean distinct core features used by active accounts in the window.|sum(distinct features per active account) / active accounts
trial_to_paid|Trial-to-paid rate|Fraction of mature trial entrants starting a paid subscription within the conversion window.|converted trial entrants / eligible trial entrants`],
['product','saas',['product','bi'],`
user_retention|Cohort user retention|Fraction of a mature starting cohort active in a specified return interval.|returning cohort users / eligible original cohort users
weekly_return_rate|Weekly return rate|Share of last week’s active population also active this week.|users active both weeks / last week’s active users
resurrection_rate|User resurrection rate|Share of previously inactive eligible users who resumed activity in the interval.|reactivated users / eligible inactive users
usage_frequency|Usage frequency|Mean number of active days per active user within the period.|total distinct user-days / distinct active users
active_account_rate|Active account rate|Share of eligible customer accounts with qualifying activity in the period.|active eligible accounts / eligible accounts
seat_activation|Seat activation rate|Fraction of provisioned seats whose users have completed activation.|activated seats / provisioned seats
support_contact_rate|Support contact rate|Share of active accounts contacting support within a fixed period.|active accounts contacting support / active accounts
repeat_feature_use|Repeat feature use rate|Share of mature feature adopters using it again within a fixed window.|adopters with repeat use / eligible first-time adopters`],
];
const caveats={
  marketing:['Align attribution windows and deduplicate people across channels.','How would selection into a campaign affect this measure?'],
  finance:['Match the reporting period, accounting basis and currency before comparing values.','Which timing or classification change could move this metric without changing operating performance?'],
  data_quality:['State the evaluation grain and coverage; unchecked records cannot be assumed valid.','Could one missing partition make this measure look better? How would you detect that?'],
  product:['Define eligibility and observation windows before comparing cohorts.','How would you distinguish a change in user mix from a change in user behavior?'],
};
export const metrics=groups.flatMap(([domain,dataset,roles,text])=>{
  const rows=text.trim().split('\n').map(l=>l.split('|')),parent=rows[0][0];
  return rows.map(([slug,title,definition,formula],i)=>({slug,title,domain,dataset,roles,definition,formula,
    interpretation:`Use ${title.toLowerCase()} to compare like periods or populations under the same definition.`,pitfalls:[caveats[domain][0]],tags:[domain],
    ...(i?{parent}:{children:rows.slice(1).map(r=>r[0])}),interview_questions:[`How would you calculate ${title.toLowerCase()} for a single reporting period?`,caveats[domain][1]]}));
});
