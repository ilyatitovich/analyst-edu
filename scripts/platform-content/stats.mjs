import { cards, deck } from './decks.mjs';
import { lesson, numbered } from './fs-utils.mjs';
import { computation } from './python.mjs';

function descriptiveKatas(ops) {
  const tasks = [];
  for (const [table, dataset, v] of [
    ['items', 'ecommerce', 'price'],
    ['employees', 'interview', 'salary'],
  ]) {
    for (const [name, ask, expr] of ops) {
      const t = computation(
        dataset,
        `${name} of ${v}`,
        `For nonmissing ${table}.${v}, ${ask}.`,
        `s = pd.read_csv("/data/${table}.csv").${v}.dropna()\nresult = float(${expr})`,
        name,
      );
      t.competencies = ['statistics', 'python'];
      tasks.push(t);
    }
  }
  return tasks;
}

const edaCards = `
Robust location|A revenue metric has a long right tail and a few extreme whales.|Report the median (and maybe trimmed mean) alongside the mean.|Extreme values pull the mean away from a typical observation.
Variability|You need a scale measure that is less sensitive to outliers than the standard deviation.|Use the interquartile range (IQR).|IQR depends on quartiles rather than squared deviations from the mean.
Skew check|Mean is much larger than the median for order value.|Describe the distribution as right-skewed and prefer robust summaries.|A long right tail lifts the mean above the median.
Correlation direction|As advertising spend rises, weekly signups also tend to rise.|Report a positive correlation and inspect the scatter.|Correlation summarizes linear co-movement, not causation.
Correlation strength|Two metrics move together loosely with large scatter around any line.|Treat correlation as weak even if the sign is stable.|Magnitude matters as much as direction for decisions.
Expected value|A discrete offer has a few mutually exclusive payouts with known probabilities.|Sum each payout times its probability.|Expectation is a probability-weighted average of outcomes.
Mode caution|A categorical survey answer is heavily multimodal.|Report several common categories rather than a single mode as “the” answer.|Mode is weak when many values tie for most frequent.
Bivariate numeric|You want to see the joint pattern of two dense numeric metrics.|Use a scatter, hexbin, or contour rather than only two separate histograms.|Marginals hide dependence structure.
Categorical vs numeric|Compare revenue across plan tiers.|Use side-by-side boxplots or summary stats by category.|Grouping by the factor reveals location and spread differences.
Spurious association|Two metrics correlate because both rise with product age or season.|Check lurking time trends and segment before claiming a direct link.|Confounding and shared drivers create misleading correlations.
`;

const probabilityCards = `
Conditional probability|A question asks how often a purchaser returned, given that they purchased.|Restrict the denominator to purchasers.|Conditional probability changes the reference population.
Independent events|Two independent actions have known marginal probabilities; both must occur.|Multiply the marginal probabilities.|Independence lets the joint probability factorize.
Union of events|A user may appear in both of two segments; estimate membership in either.|Add both marginal probabilities and subtract their intersection.|The overlap would otherwise be counted twice.
At least one|A team wants the probability of at least one failure in independent trials.|Calculate one minus the probability of no failures.|No failures is the complement of at least one failure.
Expected revenue|Several mutually exclusive outcomes have different revenues and probabilities.|Sum each revenue weighted by its probability.|Expectation is an average over the outcome distribution.
Base rates|A fraud flag is sensitive but fraud itself is rare.|Combine sensitivity, false-positive rate and prevalence.|Positive predictive value depends on how frequent fraud is before testing.
Skewed duration|A handful of sessions are much longer than the rest.|Describe typical duration with a median and report the upper tail separately.|A few extreme durations can pull the mean away from a typical session.
Sample unit|A survey samples sessions yet its conclusion concerns users.|Account for unequal numbers of sessions per user.|Frequent visitors are overrepresented in a session sample.
Mixture weights|Country-level rates need to become one overall rate.|Weight each rate by its eligible population.|Pooling counts gives more influence to larger denominators.
Variance addition|Two independent random costs are added together.|Add the component variances when computing variance of the total.|Independence makes their covariance zero.
`;

const distributionsDeckText = `
CLT for means|You average many i.i.d. observations with finite variance.|Treat the sampling distribution of the mean as approximately normal for large n.|The central limit theorem justifies normal approximations for means.
Bernoulli trials|Each user either converts or not in a period.|Model the indicator as Bernoulli and totals as Binomial.|Binary outcomes map to Bernoulli/Binomial structure.
Student t|n is modest and σ is estimated from the same sample.|Use a t reference distribution for the studentized mean.|Extra uncertainty from estimating σ widens tails versus z.
Chi-square|You need a reference law for a sum of squared standardized normals.|Use a chi-square distribution with matching degrees of freedom.|χ² arises from squared standard normals and related Pearson statistics.
F ratio|You compare two independent variance estimates or ANOVA mean squares.|Use an F distribution for the variance ratio.|F laws describe ratios of scaled chi-square quantities.
Poisson events|You count rare independent incidents in a fixed exposure window.|Start with a Poisson model (mean ≈ variance).|Poisson is the classic rare-event count distribution.
Exponential waits|Inter-arrival times are memoryless and continuous.|Use an exponential waiting-time model.|The exponential is the continuous waiting-time partner of Poisson events.
Heavy tails|A few extreme spends dominate the mean.|Prefer robust summaries or transforms before parametric means.|Means are unstable under heavy tails.
QQ normal|Points peel away in both tails on a normal QQ plot.|Conclude heavier tails than the normal reference.|QQ curvature diagnoses distributional mismatch.
Bootstrap resample|A nonlinear metric has no simple SE formula.|Resample units and recompute the full statistic.|The empirical sampling distribution approximates uncertainty.
`;

const inferenceCards = `
Repeated measures|Each sampled user contributes many correlated sessions.|Resample users with their sessions kept together.|Cluster resampling preserves within-user dependence.
Confidence coverage|An analyst explains what a nominal 95% confidence procedure promises.|Describe its long-run coverage over repeated samples under its assumptions.|The method varies across samples while a fixed population parameter does not.
P-value|An analyst needs to interpret a small p-value from a prespecified test.|Describe how extreme the result is under the null model.|A p-value conditions on the null rather than giving its posterior probability.
Power|A null result has a very wide interval spanning meaningful effect sizes.|Report that the data cannot yet rule out meaningful effects.|Inadequate precision is not evidence that the effect is zero.
Multiple outcomes|A report highlights the smallest p-value among dozens of endpoints.|Account for the family of comparisons.|Searching many null results raises the chance of a false positive.
Paired design|The same accounts provide before and after measures.|Analyze the within-account differences.|Pairing removes stable between-account variation from the contrast.
Standard error|An estimate uses the mean of independent observations.|Divide the sample standard deviation by the square root of the sample size.|A sample mean varies less than an individual observation.
Practical relevance|A huge sample detects an exceptionally small improvement.|Compare its interval against a meaningful decision threshold.|Statistical detectability and business importance are different criteria.
Selection bias|Survey response depends on the outcome even after a huge sample is collected.|Assess the nonresponse mechanism and who is absent.|More observations reduce random error but do not fix systematic exclusion.
Bootstrap interval|A nonlinear statistic has no convenient standard-error formula.|Resample observational units and recompute the full statistic.|The empirical sampling distribution can approximate uncertainty without a closed-form variance.
`;

const hypothesisCards = `
Null hypothesis|H0 typically states no effect or no difference of interest.|Write H0 as the skeptical baseline the test challenges.|Tests evaluate evidence against a null model.
Type I error|Rejecting a true null is a Type I error.|Control α as the long-run false-positive rate under H0.|False positives matter when acting on noise.
Type II error|Failing to reject a false null is a Type II error.|Track power = 1 − β for effects you care about.|Missed detections delay real improvements.
Two-sided test|Deviations in either direction would change the decision.|Pre-commit to a two-sided alternative.|Surprise regressions still matter.
CI and test|A 95% CI for a mean difference excludes 0.|Treat that as roughly matching a two-sided α = 0.05 test for the same estimand.|Intervals and tests are dual under shared assumptions.
Multiple testing|Many comparisons inflate family-wise false positives.|Adjust or pre-register a primary endpoint.|Searching many nulls finds spurious wins.
Practical significance|A tiny lift is statistically significant in a huge sample.|Compare the interval to a decision threshold before shipping.|Detectability is not the same as importance.
Paired data|Before/after measures exist on the same users.|Analyze within-user differences.|Pairing removes stable user effects.
Independence assumption|Textbook CIs assume independent observations or a stated dependence model.|State clustering and eligibility explicitly.|Dependence changes effective sample size.
One-sided risk|A one-sided test ignores the opposite direction.|Avoid one-sided tests unless the opposite result would not change action.|Pre-registered one-sided tests still need a clear decision rule.
`;

const classicalCards = `
Permutation test|You want a flexible test for a difference without leaning on a normal formula.|Shuffle labels (or signs) under H0 and recompute the statistic.|Permutation builds a null by breaking the association of interest.
t-test means|Compare average revenue between two independent randomized groups with modest n.|Use a two-sample t-test (or Welch) on the means.|t-tests studentize the mean difference with estimated variances.
Degrees of freedom|A one-sample t uses n−1 degrees of freedom.|Subtract parameters estimated from the same data when stating df.|df reflects information left after estimating unknowns.
ANOVA idea|Compare means across three or more independent groups.|Use one-way ANOVA / an F test of equal means.|ANOVA generalizes the two-group mean comparison.
Chi-square independence|A contingency table cross-classifies two categorical variables.|Use a χ² test of independence (or Fisher for tiny counts).|χ² compares observed cell counts to independence expectations.
Power and n|You must size a test for a minimum detectable effect at fixed α and power.|Solve for n from MDE, variability, α and desired power.|Sample size is a design input, not an afterthought.
Resample vs formula|Assumptions for a parametric t feel shaky but randomization is clean.|Prefer a permutation or bootstrap test aligned to the design.|Resampling respects the assignment mechanism with fewer parametric claims.
Multiple groups|Four variants are compared without a pre-registered primary.|Expect inflated false positives unless you control the family.|Multi-arm tests need multiplicity discipline.
Effect then test|Stakeholders ask only “is p < 0.05?”|Report the effect size and interval with the test decision.|A binary reject/accept hides magnitude and uncertainty.
Paired permutation|Same users provide A/B measurements in a crossover.|Permute within pairs (sign flips) rather than pooling unpaired.|Within-pair shuffles honor the paired design.
`;

const probabilityModelsCards = `
Combinations vs permutations|A team counts unordered cohorts of five users for a research panel.|Use combinations — order inside the cohort does not matter.|Combinations ignore order; permutations treat each ordering as distinct.
With vs without replacement|You sample support tickets from a small queue and do not put them back.|Model draws without replacement so earlier picks change later odds.|Without replacement the remaining pool shrinks after each draw.
Hypergeometric vs Binomial|You draw a fixed audit sample from a finite list of flagged accounts.|Prefer Hypergeometric over Binomial — the list is finite and draws deplete it.|Binomial assumes independent trials with a stable success probability.
Geometric waiting|You need the chance a salesperson closes on the first successful call under constant p.|Use a Geometric model for trials until the first success.|Geometric counts how long you wait for the first success.
Negative Binomial|A launch needs three independent wins before declaring readiness, each with fixed p.|Use Negative Binomial for trials until a fixed number of successes.|Negative Binomial generalizes Geometric from one success to r successes.
Indicator linearity|Several overlapping promo tags can fire on the same order; you want expected tag count.|Sum the tag probabilities via indicator expectation — overlaps are fine.|Linearity of expectation holds even when indicators are dependent.
Nonlinear expectation|Someone averages conversion rates across days then treats that as the overall rate.|Refuse E[g(X)] ≈ g(E[X]) — recompute from totals or the right mixture.|A nonlinear transform of the mean is not the mean of the transform.
Binomial to Poisson|n is huge, per-user failure chance is tiny, and you care about rare failure counts.|Approximate with Poisson(λ = np).|Rare independent events in many trials converge to a Poisson count.
PMF vs CDF|Stakeholders ask for P(X = k) vs P(X ≤ k) on a discrete ticket count.|Use the PMF for exact counts and the CDF for cumulative thresholds.|PMF is point mass; CDF accumulates up to a cutoff.
`;

const dependenceMixturesCards = `
Law of total probability|Overall churn mixes new and returning users with different rates.|Weight each segment’s churn by its share of users.|Total probability mixes conditional rates by the segment mix.
Conditional independence|Fraud flags look dependent overall but independent inside each risk tier.|State independence conditional on the tier, not marginally.|Conditioning on a shared driver can restore independence inside slices.
Covariance in sums|Two campaign spends rise and fall together; you need Var of their total.|Add both variances and twice the covariance.|Positive dependence inflates the variance of a sum.
Uncorrelated vs independent|Two metrics have correlation near zero after a linear adjustment.|Do not assume full independence — only that linear co-movement is gone.|Zero correlation is weaker than independence except in special cases.
Multinomial categories|Each user lands in exactly one of three channels.|Use a Multinomial (or one Multinomial row) rather than three independent Binomials.|Shares that must sum to one are dependent by construction.
Law of total expectation|Overall ARPU must reconcile two plan tiers with different means.|Mix each tier’s mean by its user weight.|E[X] = E[E[X | segment]] recovers the population mean from slices.
Law of total variance|Segment means differ and each segment still has within noise.|Report within-segment variance plus between-segment variance of means.|Total variance = average within variance + variance of group means.
Memoryless waits|Support replies often get faster after a long silence, yet someone assumes Exponential.|Reject memoryless Exponential — remaining wait still depends on elapsed time.|Many product waits age; Exponential assumes the remaining wait never does.
Beta on a rate|A conversion estimate is a single fraction with little history.|Treat the rate as uncertain (Beta-like) rather than a known constant.|A point estimate hides uncertainty about the underlying probability.
LLN vs CLT|More i.i.d. orders make the sample mean settle near the true mean.|Cite the LLN for stabilization; cite the CLT for the bell shape of that mean’s sampling distribution.|LLN is about converging averages; CLT is about their approximate normality.
Chebyshev bound|You need a distribution-free guarantee that X is rarely many SDs from its mean.|Apply Chebyshev, and expect a loose bound.|Chebyshev needs only mean and variance; tighter laws need stronger assumptions.
`;

const arrivalsAndStatesCards = `
Markov lifecycle|Users move among new, active, and churned with estimated week-to-week transition rates.|Read next-state odds from the transition matrix given today’s state.|The Markov property says the next state depends on the present, not the full history.
Stationary mix|Leadership asks whether this week’s active share is the long-run mix.|Separate the current distribution from the stationary distribution of the chain.|Short-run mix can differ from the long-run balance of the transitions.
Poisson merge|Two independent incident streams each look Poisson; you need total incidents.|Add the rates — the merged count is Poisson with the summed rate.|Independent Poisson streams superpose into one Poisson stream.
Poisson thin|One Poisson signup stream is randomly tagged email vs ads with fixed shares.|Thin into two Poisson streams with rates equal to share times the parent rate.|Independent type splits preserve the Poisson shape at reduced rates.
Transition sanity|A proposed lifecycle matrix has a row that does not sum to one.|Reject it — each row must be a probability distribution over next states.|Outgoing probabilities from a state are exhaustive and mutually exclusive.
History trap|Someone wants next-week churn odds from the full six-month path, not today’s state.|Stay with today’s state under a Markov model unless the data reject that assumption.|Extra history is unused once the present state summarizes the relevant risk.
Rate inventory|Ops merges two Poisson alert feeds then splits the total by severity with fixed shares.|Add rates to merge, then multiply by severity shares to thin.|Superposition and independent thinning compose cleanly for Poisson counts.
Absorbing churn|Churned users never return in the lifecycle matrix.|Treat churn as absorbing — the long-run active share can still be positive if other states refill.|Absorbing states trap probability mass unless inflows exist elsewhere.
`;

const edaOps = [
  ['Central tendency', 'return its median', 's.median()'],
  ['Population variance', 'return its population variance', 's.var(ddof=0)'],
  ['Empirical tail', 'return the fraction strictly above its mean', '(s>s.mean()).mean()'],
  ['Quartile gap', 'return its linearly interpolated interquartile range', 's.quantile(.75)-s.quantile(.25)'],
  ['Mean absolute deviation', 'return the mean absolute deviation from its mean', '(s-s.mean()).abs().mean()'],
];

const inferenceOps = [
  ['Estimated standard error', 'estimate the standard error of its mean using sample standard deviation', 's.sem()'],
  ['Lower endpoint', 'report mean minus 1.96 times its estimated standard error', 's.mean()-1.96*s.sem()'],
  ['Interval width', 'find the width of mean ± 1.96 estimated standard errors', '2*1.96*s.sem()'],
  ['Margin of error', 'return 1.645 estimated standard errors (normal 90% margin)', '1.645*s.sem()'],
  ['Standardized maximum', 'return the largest sample z-score using the sample standard deviation', '(s.max()-s.mean())/s.std()'],
];

const classicalOps = [
  ['Two-group mean gap', 'split the series at its median into low/high groups and return the high-group mean minus the low-group mean', 's[s>s.median()].mean()-s[s<=s.median()].mean()'],
  ['Pooled variance proxy', 'return the sample variance (ddof=1)', 's.var(ddof=1)'],
  ['Standardized effect', 'return (mean - median) / sample standard deviation', '(s.mean()-s.median())/s.std()'],
  ['Half-width 95%', 'return 1.96 times the SEM', '1.96*s.sem()'],
  ['Count above mean', 'return how many values are strictly above the mean', 'float((s>s.mean()).sum())'],
];

const skills = [
  [
    'eda-fundamentals',
    'EDA fundamentals',
    'Summarize location, scale, shape and association before modeling. Prefer robust summaries for skewed metrics and never confuse correlation with causation.',
    edaCards,
    edaOps,
  ],
  [
    'probability-fundamentals',
    'Probability fundamentals',
    'Distinguish a population parameter from a sample statistic. Condition on the right denominator and count outcomes at the unit of analysis.',
    probabilityCards,
    edaOps,
  ],
  [
    'probability-models',
    'Probability models',
    'Choose counting schemes and named discrete models — Hypergeometric, Geometric, Negative Binomial, Poisson limits — and apply linearity of indicators without forcing independence.',
    probabilityModelsCards,
    null,
  ],
  [
    'dependence-mixtures',
    'Dependence and mixtures',
    'Mix segment rates with total probability and expectation, add covariance when summing dependent metrics, and separate LLN stabilization from CLT shape.',
    dependenceMixturesCards,
    null,
  ],
  [
    'distributions-sampling',
    'Distributions and sampling',
    'Connect common distributions to product metrics and reason about sampling error, bootstrap uncertainty and long-tailed data.',
    distributionsDeckText,
    null,
  ],
  [
    'inference-basics',
    'Inference basics',
    'Uncertainty depends on design and independence, not just row count. Specify the estimator and distinguish statistical evidence from practical importance.',
    inferenceCards,
    inferenceOps,
  ],
  [
    'hypothesis-confidence',
    'Hypothesis tests and confidence intervals',
    'Design tests, interpret p-values and intervals, and separate statistical from practical significance.',
    hypothesisCards,
    null,
  ],
  [
    'classical-tests',
    'Classical hypothesis tests',
    'Choose permutation, t, ANOVA and χ² procedures with appropriate degrees of freedom, and size studies for power and MDE.',
    classicalCards,
    classicalOps,
  ],
  [
    'arrivals-and-states',
    'Arrivals and states',
    'Read lifecycle transition matrices and long-run mix, and combine or split Poisson event streams without inventing dependence.',
    arrivalsAndStatesCards,
    null,
    ['distributions-sampling'],
  ],
];

export const stats = skills.map(([slug, title, desc, cardText, ops, prerequisites]) => {
  const parsed = cards(cardText);
  const tasks = deck(parsed, Math.min(28, 3 * parsed.length));
  if (ops) tasks.push(...descriptiveKatas(ops));
  tasks.forEach((t, i) => {
    t.id = numbered(`st-${slug}`, i);
  });
  return lesson(slug, title, desc, tasks, prerequisites ? { prerequisites } : {});
});
