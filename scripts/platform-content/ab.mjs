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
  ['OEC', 'An Overall Evaluation Criterion (OEC) is:', 'A short-term measurable objective believed to drive long-term value', ['Any vanity dashboard KPI', 'Only a long-term holdout metric'], 'The OEC standardizes ship decisions when many metrics move.'],
  ['Metric taxonomy', 'Goal, driver, and guardrail metrics differ because:', 'Goals are long-term outcomes; drivers are actionable surrogates; guardrails catch harm', ['They are interchangeable labels', 'Only guardrails matter in experiments'], 'Name which role each metric plays before optimizing it.'],
  ['Goodhart', 'A driver metric fails as an OEC when:', 'It can improve without delivering the underlying goal', ['It is easy to compute', 'It moves in every experiment'], 'Optimizing a gameable proxy breaks the link to real value.'],
  ['Experiment metric', 'A good experiment metric should be:', 'Sensitive, attributable to the change, and timely enough to decide', ['Slow, noisy, and only available yearly', 'Impossible to game by definition'], 'Weak sensitivity or delayed readout blocks learning.'],
];

const metricsSkill = lesson(
  'metrics-fundamentals',
  'Metrics fundamentals',
  'Define activation, retention, conversion, North Star and OEC vocabulary so product debates stay measurable.',
  metricsCards.map(([title, prompt, answer, wrong, explanation], i) => ({
    ...quiz(`${title}: definition`, prompt, answer, wrong, explanation),
    id: numbered('exp-metrics-fundamentals', i),
    competencies: ['experimentation', 'product-sense'],
    roles: ['product'],
    tags: ['metrics'],
  })),
);

function topicLesson(slug, title, desc, cardText, quizCount) {
  const parsed = cards(cardText);
  const count = quizCount ?? Math.min(28, 3 * parsed.length);
  const tasks = deck(parsed, count).map((t, i) => ({
    ...t,
    id: numbered(`exp-${slug}`, i),
  }));
  return lesson(slug, title, desc, tasks);
}

const designLesson = topicLesson(
  'ab-design',
  'Experiment design',
  'Define assignment, eligibility, primary metric and a decision rule before exposure. Size the test for an effect important enough to act on.',
  `
Assignment unit|Teammates share one account and can influence each other.|Randomize whole accounts and analyze at the assignment level.|Account assignment reduces cross-arm contamination within teams.
Primary outcome|Several correlated conversion metrics could be used to declare success.|Prespecify a single primary decision metric or a multiplicity plan.|A fixed decision rule limits outcome shopping.
Minimum effect|A one-cent lift would not justify rollout costs.|Power the design for the smallest commercially worthwhile effect.|A meaningful effect target connects sample size to the launch decision.
Guardrail|A faster checkout might increase errors.|Set a maximum tolerable error-rate degradation before launch.|A guardrail limits unacceptable harm even when the primary metric improves.
Sticky allocation|Returning users might see different experiences on each visit.|Use stable user-level assignment.|Consistent exposure preserves the intended treatment contrast.
Novelty|A redesign may show a temporary curiosity spike.|Plan a duration that covers repeat use and full weekly cycles.|Sustained behavior can differ from first exposure.
Eligibility|A checkout intervention can only affect users who reach checkout.|Define eligible entrants before the treatment is shown.|Pretreatment eligibility avoids conditioning on behavior changed by the intervention.
Sequential monitoring|Stakeholders insist on checking evidence every day and stopping early.|Choose a valid sequential design before monitoring begins.|A sequential boundary accounts for repeated opportunities to stop.
Practical significance|The confidence interval excludes zero but the lift is smaller than rollout cost.|Treat the result as statistically detectable yet not worth shipping.|Statistical significance is not the same as a commercially meaningful effect.
Ramp exposure|A risky checkout change could harm many users if launched at full traffic.|Start at small exposure with kill-switch guardrails, then move to a powered measurement window.|Risk containment precedes collecting a decisive sample.
Trigger design|Only users who open search can see the new ranking UI.|Define the trigger population in the design so analysis matches who could experience a difference.|Exposure rules set both power and the meaning of the estimate.
`,
);

const analysisLesson = topicLesson(
  'ab-analysis',
  'Experiment analysis',
  'Verify allocation and logging before evaluating lift. Report an interval, the absolute baseline and the guardrails alongside the decision.',
  `
Sample ratio mismatch|A 50:50 allocation has a highly improbable 60:40 observed split.|Investigate assignment and logging before trusting the lift estimate.|Missing or misassigned units may systematically bias the comparison.
Variance reduction|Pre-experiment revenue strongly predicts the same users’ later revenue.|Adjust using a prespecified pretreatment covariate such as CUPED.|Removing predictable baseline variation can improve precision.
Intention to treat|Some assigned users never clicked the treatment feature.|Compare groups according to original assignment.|Conditioning on engagement can break randomized comparability.
Ratio metric|Revenue per session is computed on a user-randomized experiment.|Estimate uncertainty allowing sessions from the same user to correlate.|Individual sessions are not independent randomization units.
Absolute effect|Conversion rises from 4% to 5%; stakeholders want the extra successes per 100 users.|Report one percentage point of absolute lift.|A difference in proportions gives extra successes per eligible unit.
Relative effect|Control conversion is 4% and treatment is 5%; report lift relative to control.|Report a 25% relative increase.|The one-point absolute change is one quarter of the control rate.
Exploratory subgroup|Only one unplanned segment appears significant among many examined.|Treat it as exploratory and validate in fresh data.|Selection after inspection makes the apparent winner optimistic.
Inconclusive rollout|The interval contains both harmful and worthwhile effects.|Describe the uncertainty and assess whether collecting more data is justified.|Failure to reject zero is not proof of equivalence.
CUPED covariate|Someone wants to CUPED-adjust with a metric measured after assignment.|Refuse post-treatment covariates and use only pretreatment predictors.|Post-treatment covariates can absorb part of the treatment effect.
Overall and triggered|Triggered users show a large lift but most traffic never hits the feature.|Report both the triggered effect and the diluted overall impact on all assigned users.|Decision makers need the business-wide effect, not only the conditional estimate.
`,
);

const trustLesson = topicLesson(
  'experiment-trust',
  'Experiment trust',
  'Validate assignment, instrumentation and surprising results before you ship. Use A/A checks, SRM debugging and ethical judgment as trust gates.',
  `
Twyman law|An experiment shows an implausibly large revenue win overnight.|Run trust diagnostics and seek replication before celebrating.|Extraordinary results deserve extra verification first.
AA validation|The team has never checked whether the analysis pipeline falsely rejects the null.|Run repeated A/A tests and confirm null p-values look roughly uniform.|A/A tests validate assignment, variance and false-positive behavior.
SRM debug|An SRM appears after a mid-test filter on users who completed onboarding.|Debug pipeline stages, time slices, segments, triggers and concurrent experiments — do not interpret lift.|An SRM invalidates the contrast until the cause is understood.
Instrumentation|Exposure events are missing for a large share of assigned mobile users.|Block the ship decision until logging and join keys are trustworthy.|Broken telemetry can fabricate or hide treatment effects.
Multiplicity|Twelve secondary metrics are scanned until one looks significant.|Keep a prespecified primary metric or apply a correction hierarchy.|Unplanned fishing inflates false discoveries.
Ethics|A dark-pattern checkout test may confuse vulnerable users.|Escalate the risk review and minimize collected data before running.|Sensitive interventions need beneficence and privacy judgment, not only a p-value.
Ramp kill switch|Guardrail error rate spikes during the first 1% ramp.|Stop or roll back automatically and investigate before raising traffic.|Early ramps exist to contain harm under real-time guardrails.
Decision log|Three teams rerun similar tests with conflicting memories of past outcomes.|Write the hypothesis, design, scorecard and decision into shared memory.|Institutional notes prevent repeating known mistakes.
`,
  24,
);

const sensitivityLesson = topicLesson(
  'experiment-sensitivity',
  'Experiment sensitivity',
  'Improve power with valid triggers and CUPED, handle interference, and separate short-term OEC moves from durable long-term effects.',
  `
Triggering power|Most assigned users never open the settings page that hosts the treatment.|Analyze the triggered population that could experience a difference, after validating the trigger.|Restricting to exposed-capable units reduces noise without inventing a new treatment.
Conservative trigger|An aggressive trigger uses a post-click signal that the treatment itself changes.|Prefer a pretreatment or counterfactual-safe trigger even if it is less powerful.|Invalid triggers reintroduce selection bias.
Triggered SRM|The overall assignment is balanced but the triggered subset shows an SRM.|Investigate the trigger definition before trusting the triggered lift.|Triggered analyses need their own balance checks.
Dilution|Triggered lift is +10% but only 20% of users trigger.|Translate to about +2% overall impact on the assigned population (under stable coverage).|Overall impact ≈ triggered effect × trigger rate when effects are localized.
CUPED help|A stable pretreatment activity score correlates strongly with the outcome.|Apply CUPED with that pretreatment covariate to reduce variance.|Control variates help when they predict the outcome and are unaffected by treatment.
Outlier policy|A few whales dominate revenue variance in both arms.|Cap or binarize the metric with a prespecified rule rather than dropping winners after seeing results.|Selective dropping after peeking biases the estimate.
Interference|Sellers compete for the same limited buyer attention in a marketplace.|Randomize larger clusters or geos and monitor ecosystem metrics.|User-level randomization can leak effects across arms when units interact.
Long-term holdout|Short-term OEC improves but learning effects may reverse the gain later.|Keep a long-term holdout or reverse experiment to check durability.|Novelty and adaptation can make short-term wins diverge from long-term value.
`,
  24,
);

export const ab = [
  metricsSkill,
  designLesson,
  analysisLesson,
  trustLesson,
  sensitivityLesson,
];
