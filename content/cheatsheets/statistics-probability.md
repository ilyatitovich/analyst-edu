# Statistics & Probability cheat sheet

Formulas and definitions used in analyst interviews and A/B readouts.

## Descriptive statistics

| Stat | Formula / idea |
| --- | --- |
| Mean | \(\bar{x} = \frac{1}{n}\sum x_i\) |
| Median | Middle value (50th percentile) |
| Variance (sample) | \(s^2 = \frac{1}{n-1}\sum (x_i - \bar{x})^2\) |
| Std. deviation | \(s = \sqrt{s^2}\) |
| Percentile | Value below which p% of observations fall |
| IQR | \(\mathrm{IQR} = Q_3 - Q_1\) |

Skew: right-skewed → mean > median. Outliers pull the mean more than the median.

## Probability rules

| Rule | Formula |
| --- | --- |
| Complement | \(P(\text{not } A) = 1 - P(A)\) |
| Addition | \(P(A \cup B) = P(A) + P(B) - P(A \cap B)\) |
| Independence | \(P(A \cap B) = P(A)\,P(B)\) |
| Conditional | \(P(A \mid B) = P(A \cap B) / P(B)\) |
| Bayes | \(P(A \mid B) = \dfrac{P(B \mid A)\,P(A)}{P(B)}\) |

If events are mutually exclusive, \(P(A \cap B) = 0\) and \(P(A \cup B) = P(A) + P(B)\).

## Expectation and variance

| Quantity | Formula |
| --- | --- |
| Expectation | \(E[X] = \sum x\,P(X=x)\) (discrete) |
| Linearity | \(E[aX + bY] = a E[X] + b E[Y]\) (always) |
| Variance | \(\mathrm{Var}(X) = E[X^2] - (E[X])^2\) |
| Scaling | \(\mathrm{Var}(aX + b) = a^2 \mathrm{Var}(X)\) |
| Independence | \(\mathrm{Var}(X+Y) = \mathrm{Var}(X) + \mathrm{Var}(Y)\) if independent |
| Dependent sum | \(\mathrm{Var}(X+Y) = \mathrm{Var}(X)+\mathrm{Var}(Y)+2\,\mathrm{Cov}(X,Y)\) |

\(E[g(X)]\) is generally not \(g(E[X])\). Indicator: \(E[I_A] = P(A)\); expected overlap counts sum even when events depend.

## Common distributions

| Distribution | Use | Key facts |
| --- | --- | --- |
| Bernoulli(\(p\)) | Single success/fail | \(E=p\), \(\mathrm{Var}=p(1-p)\) |
| Binomial(\(n,p\)) | Count of successes in n trials | \(E=np\), \(\mathrm{Var}=np(1-p)\) |
| Hypergeometric | Draws without replacement from a finite list | Pool shrinks; not independent trials |
| Geometric(\(p\)) | Trials until first success | \(E=1/p\) (trials version) |
| Negative Binomial | Trials until \(r\) successes | Geometric when \(r=1\) |
| Poisson(\(\lambda\)) | Rare counts per interval | \(E=\mathrm{Var}=\lambda\); \(\approx\) Binomial when \(n\) large, \(p\) small, \(\lambda=np\) |
| Multinomial | One outcome among 3+ categories | Shares sum to 1 (dependent) |
| Normal(\(\mu, \sigma^2\)) | Continuous approx / errors | Symmetry; 68–95–99.7 rule |
| Standard normal \(Z\) | \(Z = (X - \mu) / \sigma\) | Mean 0, sd 1 |

For large \(n\) and moderate \(p\): \(\mathrm{Binomial}(n,p) \approx \mathrm{Normal}(np, np(1-p))\).

## Probability decisions

| Situation | Tool |
| --- | --- |
| Finite audit sample without replacement | Hypergeometric (not Binomial) |
| Wait until first / \(r\)-th win at fixed \(p\) | Geometric / Negative Binomial |
| Overall rate from segment rates | Law of total probability / expectation (weight by mix) |
| Why overall variance exceeds within-segment noise | Law of total variance (add variance of segment means) |
| Two metrics move together | Include \(2\,\mathrm{Cov}\) in \(\mathrm{Var}(X+Y)\) |
| More data settles the average | LLN |
| Sampling distribution of the mean looks bell-shaped | CLT |
| Distribution-free SD bound | Chebyshev (usually loose) |

## Sampling and CLT

**Law of large numbers:** sample means of i.i.d. draws settle near the population mean as \(n\) grows.

**Central Limit Theorem:** for i.i.d. samples with mean \(\mu\) and variance \(\sigma^2\), as \(n\) grows the sample mean is approximately:

\[
\bar{x} \sim \mathrm{Normal}\!\left(\mu,\; \frac{\sigma^2}{n}\right)
\]

Standard error of the mean: \(\mathrm{SE} = s / \sqrt{n}\).

Further reading (concepts): *Introduction to Probability* (Blitzstein & Hwang) for counting, mixtures, and named models beyond this sheet.

## Confidence intervals

Approximate 95% CI for a mean (large \(n\)):

\[
\bar{x} \pm 1.96 \cdot \frac{s}{\sqrt{n}}
\]

Approximate 95% CI for a proportion \(\hat{p}\):

\[
\hat{p} \pm 1.96 \sqrt{\frac{\hat{p}(1-\hat{p})}{n}}
\]

Interpretation: across repeated samples, ~95% of such intervals contain the true parameter — not “95% probability this one interval contains it” in the frequentist reading.

## Hypothesis testing

| Term | Meaning |
| --- | --- |
| \(H_0\) | Null: no effect / no difference |
| \(H_1\) | Alternative: effect exists |
| p-value | Prob. of data as extreme as observed **if \(H_0\) true** |
| \(\alpha\) | Significance level (often 0.05) |
| Type I error | Reject \(H_0\) when true (false positive); rate ≈ \(\alpha\) |
| Type II error | Fail to reject \(H_0\) when false (false negative) |
| Power | \(1 - \beta\) = Prob. detect a real effect |

Reject \(H_0\) when p-value \(< \alpha\). A small p-value is **not** the probability that \(H_0\) is true.

## Two-sample and proportion tests (A/B)

Difference of means (large samples, independent):

\[
z = \frac{\bar{x}_t - \bar{x}_c}{\sqrt{s_t^2/n_t + s_c^2/n_c}}
\]

Difference of proportions (pooled):

\[
\hat{p} = \frac{x_t + x_c}{n_t + n_c},\quad
z = \frac{\hat{p}_t - \hat{p}_c}{\sqrt{\hat{p}(1-\hat{p})\left(\frac{1}{n_t}+\frac{1}{n_c}\right)}}
\]

Relative lift:

\[
\mathrm{lift} = \frac{\hat{p}_t - \hat{p}_c}{\hat{p}_c}
\]

## A/B practical notes

- **MDE** (minimum detectable effect): smallest lift you care about; drives required sample size.
- Peeking / multiple looks inflate Type I error unless you plan sequential tests.
- Multiple metrics → multiple comparisons; pre-register primary metric.
- Segment slicing after the fact is exploratory, not confirmatory.
- Novelty / primacy effects and sample ratio mismatch (SRM) can invalidate results.

## Trustworthy experiments

| Idea | Analyst rule |
| --- | --- |
| **OEC** | Short-term ship objective believed to drive long-term value; watch Goodhart risk |
| Practical vs statistical | Detectable ≠ worth shipping |
| **A/A** | Validate assignment and false-positive behavior before trusting A/B |
| Twyman’s law | Extraordinary wins need trust checks / replication first |
| **SRM** | Do not interpret lift; debug pipeline, time, segment, trigger, intersections |
| Triggering | Analyze units that could differ; check triggered SRM; report overall impact ≈ triggered × coverage |
| **CUPED** | Pretreatment covariates only — never post-treatment |
| Interference | When units interact, consider cluster/geo randomization and ecosystem metrics |
| Long-term | Holdouts / reverse tests when short-term OEC may diverge from durable value |
| Ramp | Small exposure + kill-switch guardrails before powered measurement |

Further reading (concepts, not copied text): *Trustworthy Online Controlled Experiments* (Kohavi, Tang & Xu).

## Correlation

Pearson correlation summarizes **linear** association between two numeric series (−1 to 1). Magnitude matters as much as sign. Correlation ≠ causation (shared trends and confounders create spurious links).

## Classical tests (when to use)

| Question | Tool |
| --- | --- |
| Flexible test under randomization | Permutation / sign-flip |
| Two independent means (modest n) | Two-sample t (Welch if variances differ) |
| Three+ group means | One-way ANOVA (F) |
| Two categorical variables | χ² independence (Fisher if tiny counts) |
| Size a study | n from MDE, variability, \(\alpha\), power |

Degrees of freedom subtract parameters estimated from the same data (e.g. one-sample t uses \(n-1\)).

## Regression checklist

- Residual = \(y - \hat{y}\); OLS minimizes squared residuals.
- Dummies: drop a baseline level; watch multicollinearity and confounding.
- Confidence interval = mean response; **prediction interval** is wider (includes noise).
- Red flags: curved residuals, fan shape (heteroskedasticity), influential points, far extrapolation.

## Classification metrics

| Metric | Formula | Use when |
| --- | --- | --- |
| Precision | \(\mathrm{TP}/(\mathrm{TP}+\mathrm{FP})\) | False positives are costly |
| Recall | \(\mathrm{TP}/(\mathrm{TP}+\mathrm{FN})\) | Misses are costly |
| Specificity | \(\mathrm{TN}/(\mathrm{TN}+\mathrm{FP})\) | Correct negatives matter |
| ROC AUC | Ranking quality across thresholds | Threshold-free summary |

Accuracy misleads when the positive class is rare. Choose the operating threshold from costs, not only 0.5.

## Statistical ML / unsupervised (Data path)

| Method | Idea |
| --- | --- |
| KNN | Predict from k nearest neighbors — **scale features** first |
| Trees / forests / boosting | Nonlinear partitions; control depth, bagging, shrinkage |
| PCA | Orthogonal max-variance directions — standardize units |
| K-means / hierarchical | Exploratory segments — validate stability and actionability |

## Quick decision map

| Question | Tool |
| --- | --- |
| Summarize a skewed metric | Median + percentiles, not only mean |
| Do two numerics move together? | Correlation + scatter (not causation) |
| Is conversion different? | Two-proportion z-test / χ² |
| Is average revenue different? | Two-sample t/z-test (check skew / transform) |
| How precise is the estimate? | Confidence interval / SE |
| Did we run long enough? | Power / sample size for MDE |
| Predict a continuous metric | Linear regression (+ diagnostics) |
| Predict a rare binary event | Logistic + precision/recall, not accuracy alone |
