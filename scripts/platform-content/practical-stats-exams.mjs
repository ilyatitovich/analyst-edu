#!/usr/bin/env node
/**
 * Block exams for Practical Statistics coverage:
 * - expands path-product-exam-statistics
 * - writes path-shared-exam-modeling
 * - writes path-data-exam-statistical-ml
 *
 * Run: node scripts/platform-content/practical-stats-exams.mjs
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeMock, writeQuiz } from './fs-utils.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const content = join(here, '../../content');

function quizTask(id, skill, title, prompt, answer, wrong, explanation, competencies, roles) {
  return {
    id,
    skill,
    kind: 'quiz',
    difficulty: 2,
    title,
    prompt,
    answer,
    wrong,
    explanation,
    competencies,
    roles,
    tags: ['path-exam'],
  };
}

async function writeExam({ mockId, dir, skill, title, minutes, rows, competencies, roles }) {
  const quizIds = [];
  for (let i = 0; i < rows.length; i++) {
    const [shortTitle, prompt, answer, wrong, explanation] = rows[i];
    const id = `${mockId}-q${String(i + 1).padStart(2, '0')}`;
    quizIds.push(id);
    await writeQuiz(
      join(dir, id),
      quizTask(
        id,
        skill,
        `${title}: ${shortTitle}`,
        prompt,
        answer,
        wrong,
        explanation,
        competencies,
        roles,
      ),
    );
  }
  await writeMock(join(dir, mockId), {
    id: mockId,
    skill,
    kind: 'mock',
    difficulty: 3,
    title,
    prompt: `Timed block exit test (${rows.length} questions). Pass with at least 70%. Review mistakes and retry if needed.`,
    minutes,
    refs: quizIds,
    competencies,
    roles,
    tags: ['path-exam', 'block-assessment'],
  });
  console.log(`${mockId}: ${quizIds.length} questions`);
}

const statisticsRows = [
  ['Parameter vs statistic', 'A population mean is a:', 'Parameter', ['Statistic', 'P-value'], 'Parameters describe populations; statistics are computed from samples.'],
  ['Distribution shape', 'A right-skewed revenue distribution often has:', 'Mean greater than median', ['Mean equal median', 'Mean less than median'], 'A long right tail pulls the mean upward.'],
  ['Correlation', 'A strong correlation between spend and signups primarily shows:', 'Linear association, not proof of causation', ['That spend causes signups', 'That the mean equals the median'], 'Association can be confounded by shared drivers.'],
  ['Sampling', 'Independent random sampling reduces:', 'Variance of estimators as n grows', ['All bias automatically', 'Need for a hypothesis'], 'More i.i.d. samples improve precision, not necessarily unbiasedness.'],
  ['Named distribution', 'Rare independent event counts in a fixed window are often modeled as:', 'Poisson', ['Uniform continuous', 'Deterministic constant'], 'Poisson is the classic rare-event count model.'],
  ['Hypergeometric', 'You draw a fixed audit sample without replacement from a finite flagged-account list. Prefer:', 'Hypergeometric over Binomial', ['Binomial with the same p forever', 'A memoryless Exponential wait'], 'Finite draws without replacement deplete the pool; Binomial assumes independent trials with stable p.'],
  ['Mix variance', 'Overall metric variance across segments equals:', 'Average within-segment variance plus variance of segment means', ['Only the largest segment’s variance', 'Covariance of independent sums only'], 'Law of total variance splits noise inside segments from mix shift between them.'],
  ['CI meaning', 'A 95% CI procedure promises:', 'Long-run coverage of the parameter under its assumptions', ['95% probability the parameter is random', 'Practical importance'], 'Coverage is a property of the procedure over repeated samples.'],
  ['Hypothesis test', 'A small p-value means:', 'Data are surprising under the null model', ['The alternative is true', 'Effect size is large'], 'P-values quantify extremeness under H0, not effect magnitude.'],
  ['Classical test', 'Comparing means across three randomized groups usually starts with:', 'One-way ANOVA / an F test', ['A single unpaired t ignoring groups', 'Only a correlation'], 'ANOVA generalizes two-group mean comparisons.'],
  ['Permutation', 'A permutation test builds a null by:', 'Shuffling labels (or signs) and recomputing the statistic', ['Fitting a deeper neural net', 'Dropping all outliers first'], 'Resampling respects the assignment mechanism under H0.'],
  ['Power', 'Sample size for an experiment should be driven by:', 'MDE, variability, α and desired power', ['Only how many rows fit in memory', 'The p-value from a pilot peek'], 'Treat n as a design input tied to the decision threshold.'],
];

const modelingRows = [
  ['Residual', 'In OLS, a residual is:', 'Observed y minus fitted ŷ', ['The slope alone', 'The p-value'], 'Residuals measure leftover unexplained variation.'],
  ['Dummy coding', 'A three-level category in linear regression is usually encoded as:', 'Two indicator columns vs a baseline level', ['A single integer 1,2,3 with no baseline care', 'Only interaction terms'], 'Drop one level to avoid the dummy variable trap.'],
  ['Confounding', 'A predictor’s coefficient shrinks after adding a shared driver. That suggests:', 'Possible confounding / omitted variable bias before', ['Proof the first predictor was causal', 'That R² must be zero'], 'Omitted confounders distort slopes.'],
  ['Extrapolation', 'Using a model far outside the training range of X is:', 'Risky — trends may not continue', ['Always safe if R² is high', 'Required for OLS'], 'High in-sample fit does not license far extrapolation.'],
  ['Prediction interval', 'Compared with a mean confidence interval at x0, a prediction interval is:', 'Wider because it includes residual noise', ['Always narrower', 'Identical by definition'], 'New observations add irreducible error.'],
  ['Logistic', 'Logistic regression models binary outcomes with:', 'A logit link on log-odds', ['Ordinary squared error only', 'K-means clusters'], 'Logits map linear predictors into (0,1) probabilities.'],
  ['Precision', 'When false positives are very costly, prioritize:', 'Precision = TP / (TP + FP)', ['Recall only', 'Accuracy on a 1% positive class'], 'Precision asks how often positive calls are correct.'],
  ['Imbalance', 'With a 1% positive class, high accuracy can still mean:', 'Almost no true positives were found', ['Perfect ranking', 'AUC must be 1'], 'Accuracy is misleading under rarity.'],
];

const mlRows = [
  ['KNN scale', 'Before KNN on mixed-unit features, you should:', 'Standardize features so distance is not unit-dominated', ['Drop all continuous features', 'Always set k to 1'], 'Unscaled features warp neighbor search.'],
  ['Tree depth', 'Very deep trees without limits tend to:', 'Overfit training quirks', ['Always generalize better', 'Remove the need for validation'], 'Stopping rules trade fit against generalization.'],
  ['Random forest', 'Random forests reduce tree correlation by:', 'Randomizing features at splits as well as bagging rows', ['Using only k=1 neighbors', 'Dropping the target from training'], 'Feature randomness decorrelates base learners.'],
  ['Boosting risk', 'Aggressive boosting without shrinkage/early stopping often:', 'Overfits', ['Guarantees causal effects', 'Removes the need for holdout'], 'Boosting needs regularization.'],
  ['PCA', 'PCA finds directions that:', 'Maximize variance (after sensible scaling)', ['Maximize classification accuracy by definition', 'Replace the need for domain checks'], 'Components compress shared variation.'],
  ['K-means', 'K-means primarily minimizes:', 'Within-cluster sum of squares for a chosen k', ['Cross-entropy vs labels', 'Spearman correlation'], 'It finds compact partitions in feature space.'],
  ['Cluster caution', 'Pretty in-sample clusters that change every bootstrap are:', 'Unstable — treat as exploratory', ['Ready for automated billing decisions', 'Proof of causation'], 'Stability and usefulness beat aesthetics.'],
];

await writeExam({
  mockId: 'path-product-exam-statistics',
  dir: join(content, 'roles/product'),
  skill: 'role-product',
  title: 'Product track · statistics block exam',
  minutes: 30,
  rows: statisticsRows,
  competencies: ['statistics'],
  roles: ['product'],
});

await writeExam({
  mockId: 'path-shared-exam-modeling',
  dir: join(content, 'roles/shared'),
  skill: 'regression-basics',
  title: 'Modeling block exam',
  minutes: 25,
  rows: modelingRows,
  competencies: ['statistics'],
  roles: ['product', 'bi', 'data', 'marketing', 'financial'],
});

await writeExam({
  mockId: 'path-data-exam-statistical-ml',
  dir: join(content, 'roles/data'),
  skill: 'role-data',
  title: 'Data track · statistical ML block exam',
  minutes: 25,
  rows: mlRows,
  competencies: ['statistics'],
  roles: ['data'],
});

console.log('practical-stats exams written');
