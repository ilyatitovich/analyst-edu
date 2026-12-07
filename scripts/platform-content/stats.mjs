import { cards, deck } from './decks.mjs';
import { lesson, numbered } from './fs-utils.mjs';
import { computation } from './python.mjs';

const specs=[
  ['probability-fundamentals','Probability fundamentals','Distinguish a population parameter from a sample statistic. Condition on the right denominator and count outcomes at the unit of analysis.',`
Conditional probability|A question asks how often a purchaser returned, given that they purchased.|Restrict the denominator to purchasers.|Conditional probability changes the reference population.
Independent events|Two independent actions have known marginal probabilities; both must occur.|Multiply the marginal probabilities.|Independence lets the joint probability factorize.
Union of events|A user may appear in both of two segments; estimate membership in either.|Add both marginal probabilities and subtract their intersection.|The overlap would otherwise be counted twice.
At least one|A team wants the probability of at least one failure in independent trials.|Calculate one minus the probability of no failures.|No failures is the complement of at least one failure.
Expected revenue|Several mutually exclusive outcomes have different revenues and probabilities.|Sum each revenue weighted by its probability.|Expectation is an average over the outcome distribution.
Base rates|A fraud flag is sensitive but fraud itself is rare.|Combine sensitivity, false-positive rate and prevalence.|Positive predictive value depends on how frequent fraud is before testing.
Skewed duration|A handful of sessions are much longer than the rest.|Describe typical duration with a median and report the upper tail separately.|A few extreme durations can pull the mean away from a typical session.
Sample unit|A survey samples sessions yet its conclusion concerns users.|Account for unequal numbers of sessions per user.|Frequent visitors are overrepresented in a session sample.
Mixture weights|Country-level rates need to become one overall rate.|Weight each rate by its eligible population.|Pooling counts gives more influence to larger denominators.
Variance addition|Two independent random costs are added together.|Add the component variances when computing variance of the total.|Independence makes their covariance zero.`,
  [
    ['Central tendency','return its median','s.median()'],['Population variance','return its population variance','s.var(ddof=0)'],
    ['Empirical tail','return the fraction strictly above its mean','(s>s.mean()).mean()'],['Quartile gap','return its linearly interpolated interquartile range','s.quantile(.75)-s.quantile(.25)'],
    ['Mean absolute deviation','return the mean absolute deviation from its mean','(s-s.mean()).abs().mean()'],
  ]],
  ['inference-basics','Inference basics','Uncertainty depends on design and independence, not just row count. Specify the estimator and distinguish statistical evidence from practical importance.',`
Repeated measures|Each sampled user contributes many correlated sessions.|Resample users with their sessions kept together.|Cluster resampling preserves within-user dependence.
Confidence coverage|An analyst explains what a nominal 95% confidence procedure promises.|Describe its long-run coverage over repeated samples under its assumptions.|The method varies across samples while a fixed population parameter does not.
P-value|An analyst needs to interpret a small p-value from a prespecified test.|Describe how extreme the result is under the null model.|A p-value conditions on the null rather than giving its posterior probability.
Power|A null result has a very wide interval spanning meaningful effect sizes.|Report that the data cannot yet rule out meaningful effects.|Inadequate precision is not evidence that the effect is zero.
Multiple outcomes|A report highlights the smallest p-value among dozens of endpoints.|Account for the family of comparisons.|Searching many null results raises the chance of a false positive.
Paired design|The same accounts provide before and after measures.|Analyze the within-account differences.|Pairing removes stable between-account variation from the contrast.
Standard error|An estimate uses the mean of independent observations.|Divide the sample standard deviation by the square root of the sample size.|A sample mean varies less than an individual observation.
Practical relevance|A huge sample detects an exceptionally small improvement.|Compare its interval against a meaningful decision threshold.|Statistical detectability and business importance are different criteria.
Selection bias|Survey response depends on the outcome even after a huge sample is collected.|Assess the nonresponse mechanism and who is absent.|More observations reduce random error but do not fix systematic exclusion.
Bootstrap interval|A nonlinear statistic has no convenient standard-error formula.|Resample observational units and recompute the full statistic.|The empirical sampling distribution can approximate uncertainty without a closed-form variance.`,
  [
    ['Estimated standard error','estimate the standard error of its mean using sample standard deviation','s.sem()'],
    ['Lower endpoint','report mean minus 1.96 times its estimated standard error','s.mean()-1.96*s.sem()'],
    ['Interval width','find the width of mean ± 1.96 estimated standard errors','2*1.96*s.sem()'],
    ['Margin of error','return 1.645 estimated standard errors (normal 90% margin)','1.645*s.sem()'],
    ['Standardized maximum','return the largest sample z-score using the sample standard deviation','(s.max()-s.mean())/s.std()'],
  ]],
];
export const stats = specs.map(([slug,title,desc,c,ops])=>{
  const tasks=deck(cards(c),28);
  for(const [table,dataset,v] of [['items','ecommerce','price'],['employees','interview','salary']]){
    for(const [name,ask,expr] of ops) {
      const t=computation(dataset,`${name} of ${v}`,`For nonmissing ${table}.${v}, ${ask}.`,`s = pd.read_csv("/data/${table}.csv").${v}.dropna()\nresult = float(${expr})`,desc);
      t.competencies=['statistics','python'];
      tasks.push(t);
    }
  }
  tasks.forEach((t,i)=>t.id=numbered(`st-${slug}`,i));
  return lesson(slug,title,desc,tasks);
});
