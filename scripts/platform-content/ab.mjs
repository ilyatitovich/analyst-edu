import { cards, deck } from './decks.mjs';
import { lesson, numbered, quiz } from './fs-utils.mjs';

const metricsCards = [
  ['DAU', 'Daily active users counts:', 'Distinct users with a qualifying activity that day', ['Page views', 'Installs only'], 'Agree the activity event before comparing DAU.'],
  ['Retention D1', 'D1 retention is:', 'Share of eligible users who return on day 1', ['Users who churn forever', 'Sessions per user'], 'Eligibility and return definition must be explicit.'],
  ['Conversion', 'A conversion rate needs:', 'A clear numerator event and eligible denominator', ['Only a percentage in a slide', 'Revenue alone'], 'Ambiguous denominators break comparisons.'],
  ['Activation', 'Activation differs from signup when:', 'Value requires a later key action', ['They are always identical', 'Ads define value'], 'Measure the value moment, not registration.'],
  ['North Star', 'Pick a North Star that:', 'Reflects delivered value and leading retention/revenue', ['Is easiest to game', 'Ignores user value'], 'Gaming a vanity metric misleads the roadmap.'],
  ['ARPU', 'ARPU divides revenue by:', 'Users in the period (define carefully)', ['Only payers always', 'Page views'], 'State whether ARPU includes non-payers.'],
  ['Churn', 'Logo churn tracks:', 'Accounts that stop being customers', ['Page bounce rate', 'CPU usage'], 'Logo vs revenue churn answer different questions.'],
  ['Stickiness', 'DAU/MAU approximates:', 'How often monthly users show up daily', ['Average spend', 'NPS'], 'Stickiness is engagement frequency, not happiness.'],
  ['Funnel', 'Step conversion should use:', 'Users who reached the previous step', ['All site visitors for every step', 'Only purchasers'], 'Conditional step rates locate the drop-off.'],
  ['Guardrail', 'A guardrail metric protects against:', 'Harmful side effects while optimizing the primary', ['Slower dashboards', 'SQL errors only'], 'Ship decisions need both primary and guardrails.'],
];

const metricsSkill = lesson(
  'metrics-fundamentals',
  'Metrics fundamentals',
  'Define activation, retention, conversion and North Star metrics so product debates stay measurable.',
  metricsCards.map(([title, prompt, answer, wrong, explanation], i) => ({
    ...quiz(`${title}: definition`, prompt, answer, wrong, explanation),
    id: numbered('exp-metrics-fundamentals', i),
    competencies: ['experimentation', 'product-sense'],
    roles: ['product'],
    tags: ['metrics'],
  })),
);

const topics=[
  ['ab-design','Experiment design','Define assignment, eligibility, primary metric and a decision rule before exposure. Size the test for an effect important enough to act on.',`
Assignment unit|Teammates share one account and can influence each other.|Randomize whole accounts and analyze at the assignment level.|Account assignment reduces cross-arm contamination within teams.
Primary outcome|Several correlated conversion metrics could be used to declare success.|Prespecify a single primary decision metric or a multiplicity plan.|A fixed decision rule limits outcome shopping.
Minimum effect|A one-cent lift would not justify rollout costs.|Power the design for the smallest commercially worthwhile effect.|A meaningful effect target connects sample size to the launch decision.
Guardrail|A faster checkout might increase errors.|Set a maximum tolerable error-rate degradation before launch.|A guardrail limits unacceptable harm even when the primary metric improves.
Sticky allocation|Returning users might see different experiences on each visit.|Use stable user-level assignment.|Consistent exposure preserves the intended treatment contrast.
Novelty|A redesign may show a temporary curiosity spike.|Plan a duration that covers repeat use and full weekly cycles.|Sustained behavior can differ from first exposure.
Eligibility|A checkout intervention can only affect users who reach checkout.|Define eligible entrants before the treatment is shown.|Pretreatment eligibility avoids conditioning on behavior changed by the intervention.
Sequential monitoring|Stakeholders insist on checking evidence every day and stopping early.|Choose a valid sequential design before monitoring begins.|A sequential boundary accounts for repeated opportunities to stop.`],
  ['ab-analysis','Experiment analysis','Verify allocation and logging before evaluating lift. Report an interval, the absolute baseline and the guardrails alongside the decision.',`
Sample ratio mismatch|A 50:50 allocation has a highly improbable 60:40 observed split.|Investigate assignment and logging before trusting the lift estimate.|Missing or misassigned units may systematically bias the comparison.
Variance reduction|Pre-experiment revenue strongly predicts the same users’ later revenue.|Adjust using a prespecified pretreatment covariate such as CUPED.|Removing predictable baseline variation can improve precision.
Intention to treat|Some assigned users never clicked the treatment feature.|Compare groups according to original assignment.|Conditioning on engagement can break randomized comparability.
Ratio metric|Revenue per session is computed on a user-randomized experiment.|Estimate uncertainty allowing sessions from the same user to correlate.|Individual sessions are not independent randomization units.
Absolute effect|Conversion rises from 4% to 5%; stakeholders want the extra successes per 100 users.|Report one percentage point of absolute lift.|A difference in proportions gives extra successes per eligible unit.
Relative effect|Control conversion is 4% and treatment is 5%; report lift relative to control.|Report a 25% relative increase.|The one-point absolute change is one quarter of the control rate.
Exploratory subgroup|Only one unplanned segment appears significant among many examined.|Treat it as exploratory and validate in fresh data.|Selection after inspection makes the apparent winner optimistic.
Inconclusive rollout|The interval contains both harmful and worthwhile effects.|Describe the uncertainty and assess whether collecting more data is justified.|Failure to reject zero is not proof of equivalence.`],
];
export const ab=[
  metricsSkill,
  ...topics.map(([slug,title,desc,c])=>lesson(slug,title,desc,deck(cards(c),23).map((t,i)=>({...t,id:numbered(`exp-${slug}`,i)})))),
];
