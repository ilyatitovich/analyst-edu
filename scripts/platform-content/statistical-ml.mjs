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

const supervisedCards = `
KNN idea|A new row should inherit a label from nearby training rows.|Use k-nearest neighbors with a distance metric on features.|KNN predicts from local neighbors in feature space.
Feature scale|One feature is in dollars and another is in 0–1 rates before KNN.|Standardize (z-score) features so distance is not dominated by units.|Unscaled features warp neighbor search.
Choosing k|k=1 memorizes noise; very large k oversmooths.|Tune k with validation; prefer odd k for binary ties.|Bias–variance tradeoff sits in the neighborhood size.
KNN as features|You want a nonlinear summary as an input to a linear model.|Add KNN predictions or neighbor statistics as engineered features.|Neighbor scores can enrich simpler models.
Tree split|A decision tree partitions on feature thresholds.|Recursively pick splits that reduce impurity (e.g. Gini/entropy).|Trees are piecewise-constant partitions of feature space.
Tree depth|An unpruned tree fits every training quirk.|Limit depth or require minimum leaf size to reduce overfitting.|Stopping rules trade fit against generalization.
Bagging|You want lower variance than a single deep tree.|Bootstrap samples and average (or vote) many trees.|Bagging stabilizes unstable base learners.
Random forest|Trees in a bagged ensemble are too correlated.|Also randomize feature choices at splits (random forest).|Feature randomness decorrelates trees.
Variable importance|Stakeholders ask which inputs drive a forest.|Report permutation or impurity-based importance with caveats.|Importance is associative, not automatically causal.
Boosting|You iteratively fit models to residual errors.|Use gradient boosting with regularization and early stopping.|Boosting reduces bias carefully; overfit without shrinkage.
`;

const unsupervisedCards = `
PCA goal|Many numeric features are highly correlated.|Use PCA to find orthogonal directions of maximum variance.|Principal components compress shared variation.
PCA interpret|PC1 loads heavily on several spend metrics.|Describe it as a general “spend intensity” axis, then validate.|Loadings guide interpretation but need domain checks.
Scaling before PCA|Features have incompatible units.|Standardize before PCA so scale does not dominate variance.|Variance-based methods are unit-sensitive.
K-means idea|You want k compact groups of similar rows.|Run k-means minimizing within-cluster sum of squares.|K-means finds spherical-ish partitions in feature space.
Choosing k|Elbow/silhouette disagree slightly.|Combine quantitative scores with whether clusters are actionable.|k is both statistical and product judgment.
Hierarchical clusters|You need a multi-resolution view of similarity.|Use agglomerative clustering and cut a dendrogram.|Hierarchies show nested groupings.
Distance choice|Features mix binary flags and continuous measures.|Be cautious: mixed types need thoughtful distance or separate encodings.|Gower-like distances exist; naive Euclidean often fails.
Dominant feature|One high-variance column dictates every cluster.|Scale or exclude dominant features and re-check.|Unbalanced scales create trivial clusters.
Cluster validity|Clusters look neat in-sample but not stable across bootstrap.|Treat them as exploratory until they predict or explain decisions.|Stability and usefulness beat pretty plots.
When not to cluster|The business question is a labeled prediction task with clear targets.|Prefer supervised models over unsupervised segments.|Clustering is for structure discovery, not every prediction problem.
`;

const supervisedOps = [
  ['Neighbor scale', 'return the sample standard deviation (for z-score style scaling)', 's.std()'],
  ['Z of median', 'return (median - mean) / sample std', '(s.median()-s.mean())/s.std()'],
  ['Within half IQR', 'return the fraction of values within 0.5 IQR of the median', '((s-s.median()).abs()<=0.5*(s.quantile(.75)-s.quantile(.25))).mean()'],
  ['Top decile share', 'return mean of values at or above the 90th percentile divided by overall mean', 's[s>=s.quantile(0.9)].mean()/s.mean()'],
  ['Range span', 'return (max - min) / sample std', '(s.max()-s.min())/s.std()'],
];

const unsupervisedOpsSafe = [
  ['Standardized max', 'return the max after centering and dividing by sample std', '(s.max()-s.mean())/s.std()'],
  ['Mean of top 10%', 'return the mean of values at or above the 90th percentile', 's[s>=s.quantile(0.9)].mean()'],
  ['CV', 'return sample std divided by mean', 's.std()/s.mean()'],
  ['IQR over std', 'return IQR divided by sample std', '(s.quantile(.75)-s.quantile(.25))/s.std()'],
  ['Centered L2', 'return sqrt of mean squared deviation from the mean', '((s-s.mean())**2).mean()**0.5'],
];

function build(slug, title, desc, cardText, ops) {
  const tasks = deck(cards(cardText), 28);
  if (ops) tasks.push(...seriesKatas(ops));
  tasks.forEach((t, i) => {
    t.id = numbered(`ml-${slug}`, i);
  });
  return lesson(slug, title, desc, tasks);
}

export const statisticalMl = [
  build(
    'supervised-ml-basics',
    'Supervised statistical ML',
    'Apply KNN, trees, bagging/random forests and boosting at the decision level — distance, scaling, depth, importance and overfit controls.',
    supervisedCards,
    supervisedOps,
  ),
  build(
    'unsupervised-basics',
    'Unsupervised learning basics',
    'Use PCA and clustering as exploratory tools: scale features, choose k thoughtfully, and validate whether segments are stable and actionable.',
    unsupervisedCards,
    unsupervisedOpsSafe,
  ),
];
