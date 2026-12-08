import { cards, deck } from './decks.mjs';
import { lesson, numbered } from './fs-utils.mjs';
import { computation } from './python.mjs';

function seriesKatas(ops) {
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

const regressionBasicsCards = `
Fitted vs residual|A linear model predicts ŷ for each row.|Interpret residual as y − ŷ, the leftover unexplained part.|Residuals diagnose what the line failed to capture.
Least squares|You fit a simple line through noisy (x, y) points.|Minimize the sum of squared residuals.|OLS is the classic squared-error criterion.
Slope meaning|In revenue ~ β0 + β1·spend, β1 is:|The expected change in revenue for a one-unit spend increase, holding the model form.|Slopes are marginal associations under the fitted equation.
Prediction vs explanation|Stakeholders want forecasts next quarter more than coefficient stories.|Optimize predictive accuracy and validate out of sample.|Prediction and causal explanation are different goals.
Dummy coding|A three-level plan factor enters a linear model.|Use indicator columns vs a baseline level (drop one category).|Dummy variables encode categorical levels numerically.
Correlated predictors|Two regressors move almost in lockstep.|Expect unstable, hard-to-interpret individual coefficients.|Multicollinearity inflates coefficient variance.
Confounding|A predictor looks strong until a shared driver is included.|Add the confounder (or redesign) before claiming a direct effect.|Omitted variables bias slopes.
Interaction|The spend effect differs for new vs returning users.|Include a product term (or stratified models) for the interaction.|Interactions let slopes change across groups.
Multiple R-style fit|Several predictors jointly explain a continuous outcome.|Fit a multiple linear regression and assess overall fit.|Multiple regression extends the single-predictor line.
Extrapolation|A model trained on spend $10–$100 is asked about $10,000.|Refuse or heavily caveat predictions far outside the training support.|Linear trends need not continue outside observed ranges.
`;

const regressionDiagnosticsCards = `
CI vs PI|You need uncertainty for the mean response at x0 versus a new draw at x0.|Use a confidence interval for the mean and a wider prediction interval for a new observation.|Prediction intervals include residual noise.
Influence|One point with unusual x and large residual flips the slope.|Inspect leverage/influence and refit without it as a sensitivity check.|Influential points can dominate OLS.
Heteroskedasticity|Residual spread grows with fitted values.|Avoid trusting constant-variance SEs; consider transforms or robust SEs.|Unequal variance breaks classical SE formulas.
Nonlinearity|Residuals show a clear curve against a predictor.|Add nonlinear terms, splines, or transform x/y.|Straight-line bias shows up in residual patterns.
Normal errors|Inference uses t-based intervals but residuals are heavy-tailed.|Treat p-values cautiously; bootstrap or robust methods may help.|t intervals lean on approximate error normality for small n.
Outlier vs leverage|A point is far in y but typical in x.|It is an outlier in the response; check influence separately.|Leverage is about unusual x; outliers are unusual y given x.
Partial residual|You suspect a nonlinear effect after adjusting for other predictors.|Inspect partial residual / component-plus-residual style plots.|They reveal leftover structure vs one predictor.
Weighted fit|Some rows are known to be noisier than others.|Down-weight high-variance rows if the noise model is trusted.|Weighted least squares targets heteroskedastic designs.
Model selection caution|Stepwise search over many predictors on the same data.|Expect overfitting and unstable selections without holdout or penalization.|In-sample search inflates apparent fit.
Assumptions checklist|Before shipping regression-based decisions, verify:|Linearity, independence, comparable variance, and limited extrapolation.|Diagnostics exist to stress-test those assumptions.
`;

const classificationCards = `
Logit link|A binary outcome needs probabilities between 0 and 1.|Use logistic regression with a logit link on the log-odds.|Logits map linear predictors into (0,1) probabilities.
Odds ratio|A logistic coefficient on a dummy is 0.7.|Interpret exp(0.7) as a multiplicative change in odds vs baseline.|Coefficients on the logit scale become odds ratios after exp.
Confusion matrix|You threshold predicted probabilities into classes.|Tabulate TP, FP, TN, FN against labels.|The confusion matrix is the root of most classification metrics.
Precision|False positives are costly (e.g., fraud blocks).|Optimize precision = TP / (TP + FP).|Precision asks how often positive calls are right.
Recall|Missing a true positive is costly (e.g., churn intervention).|Optimize recall = TP / (TP + FN).|Recall asks how many actual positives you catch.
Specificity|You care about correctly clearing negatives.|Track specificity = TN / (TN + FP).|Specificity complements recall on the negative class.
ROC AUC|You need a threshold-free ranking quality summary.|Report ROC AUC of scores vs labels.|AUC summarizes TPR/FPR tradeoffs across thresholds.
Rare class|Positives are 1% of rows.|Accuracy can look great while missing almost all positives.|Class imbalance makes accuracy misleading.
Imbalance tactics|A rare-event classifier ignores the minority class.|Use resampling, class weights, or cost-sensitive thresholds — then validate carefully.|Balance techniques must not leak labels.
Threshold choice|Default 0.5 probability cutoff mismatches business costs.|Choose a threshold from a cost or precision-recall tradeoff.|Operating point is a product decision, not a math constant.
`;

const regressionOpsSafe = [
  ['Centered sum squares', 'return the sum of squared deviations from the mean', '((s-s.mean())**2).sum()'],
  ['Mean absolute residual', 'return the mean absolute residual when predicting every value by the mean', '(s-s.mean()).abs().mean()'],
  ['Z of max', 'return (max - mean) / sample std', '(s.max()-s.mean())/s.std()'],
  ['Corr with squared', 'return Pearson correlation between the series and its square', 's.corr(s**2)'],
  ['Variance ratio', 'return sample variance divided by population variance (ddof 1 vs 0)', 's.var(ddof=1)/s.var(ddof=0)'],
];

const classificationOps = [
  ['Positive rate', 'treat values above the median as the positive class and return that rate', '(s>s.median()).mean()'],
  ['Precision proxy', 'among values above the 75th percentile, return the fraction that are also above the median', '((s>s.quantile(0.75)) & (s>s.median())).sum()/max((s>s.quantile(0.75)).sum(),1)'],
  ['Recall proxy', 'among values above the median, return the fraction that are also above the 75th percentile', '((s>s.median()) & (s>s.quantile(0.75))).sum()/max((s>s.median()).sum(),1)'],
  ['Balanced split', 'return absolute difference between share above median and 0.5', 'abs((s>s.median()).mean()-0.5)'],
  ['Tail mass', 'return the fraction of total sum coming from values above the 90th percentile', 's[s>s.quantile(0.9)].sum()/s.sum()'],
];

function build(slug, title, desc, cardText, ops) {
  const tasks = deck(cards(cardText), 28);
  if (ops) tasks.push(...seriesKatas(ops));
  tasks.forEach((t, i) => {
    t.id = numbered(`md-${slug}`, i);
  });
  return lesson(slug, title, desc, tasks);
}

export const modeling = [
  build(
    'regression-basics',
    'Regression basics',
    'Fit and interpret linear models: residuals, slopes, dummies, confounding and interactions — and know prediction versus explanation.',
    regressionBasicsCards,
    regressionOpsSafe,
  ),
  build(
    'regression-diagnostics',
    'Regression diagnostics',
    'Stress-test linear models for extrapolation, influence, unequal variance, nonlinearity and interval type before you trust coefficients.',
    regressionDiagnosticsCards,
    null,
  ),
  build(
    'classification-basics',
    'Classification basics',
    'Use logistic thinking, confusion-matrix metrics, ROC/AUC and imbalance-aware thresholds for binary decisions.',
    classificationCards,
    classificationOps,
  ),
];
