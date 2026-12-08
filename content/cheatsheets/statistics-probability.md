# Statistics & Probability cheat sheet

Formulas and definitions used in analyst interviews and A/B readouts.

## Descriptive statistics

| Stat | Formula / idea |
| --- | --- |
| Mean | `mean = sum(x_i) / n` |
| Median | Middle value (50th percentile) |
| Variance (sample) | `s² = sum((x_i - mean)²) / (n - 1)` |
| Std. deviation | `s = sqrt(s²)` |
| Percentile | Value below which p% of observations fall |
| IQR | `Q3 - Q1` |

Skew: right-skewed → mean > median. Outliers pull the mean more than the median.

## Probability rules

| Rule | Formula |
| --- | --- |
| Complement | `P(not A) = 1 - P(A)` |
| Addition | `P(A or B) = P(A) + P(B) - P(A and B)` |
| Independence | `P(A and B) = P(A) * P(B)` |
| Conditional | `P(A \| B) = P(A and B) / P(B)` |
| Bayes | `P(A \| B) = P(B \| A) * P(A) / P(B)` |

If events are mutually exclusive, `P(A and B) = 0` and `P(A or B) = P(A) + P(B)`.

## Expectation and variance

| Quantity | Formula |
| --- | --- |
| Expectation | `E[X] = sum(x * P(X=x))` (discrete) |
| Linearity | `E[aX + bY] = a E[X] + b E[Y]` (always) |
| Variance | `Var(X) = E[X²] - (E[X])²` |
| Scaling | `Var(aX + b) = a² Var(X)` |
| Independence | `Var(X+Y) = Var(X) + Var(Y)` if independent |

## Common distributions

| Distribution | Use | Key facts |
| --- | --- | --- |
| Bernoulli(p) | Single success/fail | `E=p`, `Var=p(1-p)` |
| Binomial(n,p) | Count of successes in n trials | `E=np`, `Var=np(1-p)` |
| Poisson(λ) | Rare counts per interval | `E=Var=λ` |
| Normal(μ, σ²) | Continuous approx / errors | Symmetry; 68–95–99.7 rule |
| Standard normal Z | `Z = (X - μ) / σ` | Mean 0, sd 1 |

For large n and moderate p: `Binomial(n,p) ≈ Normal(np, np(1-p))`.

## Sampling and CLT

**Central Limit Theorem:** for i.i.d. samples with mean μ and variance σ², as n grows the sample mean is approximately:

```text
mean ~ Normal(μ, σ² / n)
```

Standard error of the mean: `SE = s / sqrt(n)`.

## Confidence intervals

Approximate 95% CI for a mean (large n):

```text
mean ± 1.96 * s / sqrt(n)
```

Approximate 95% CI for a proportion `p_hat`:

```text
p_hat ± 1.96 * sqrt(p_hat * (1 - p_hat) / n)
```

Interpretation: across repeated samples, ~95% of such intervals contain the true parameter — not “95% probability this one interval contains it” in the frequentist reading.

## Hypothesis testing

| Term | Meaning |
| --- | --- |
| H0 | Null: no effect / no difference |
| H1 | Alternative: effect exists |
| p-value | Prob. of data as extreme as observed **if H0 true** |
| α | Significance level (often 0.05) |
| Type I error | Reject H0 when true (false positive); rate ≈ α |
| Type II error | Fail to reject H0 when false (false negative) |
| Power | `1 - β` = Prob. detect a real effect |

Reject H0 when p-value < α. A small p-value is **not** the probability that H0 is true.

## Two-sample and proportion tests (A/B)

Difference of means (large samples, independent):

```text
z = (mean_t - mean_c) / sqrt(s_t²/n_t + s_c²/n_c)
```

Difference of proportions (pooled):

```text
p_hat = (x_t + x_c) / (n_t + n_c)
z = (p_t - p_c) / sqrt(p_hat * (1 - p_hat) * (1/n_t + 1/n_c))
```

Relative lift:

```text
lift = (p_t - p_c) / p_c
```

## A/B practical notes

- **MDE** (minimum detectable effect): smallest lift you care about; drives required sample size.
- Peeking / multiple looks inflate Type I error unless you plan sequential tests.
- Multiple metrics → multiple comparisons; pre-register primary metric.
- Segment slicing after the fact is exploratory, not confirmatory.
- Novelty / primacy effects and sample ratio mismatch (SRM) can invalidate results.

## Correlation

Pearson correlation summarizes **linear** association between two numeric series (−1 to 1). Magnitude matters as much as sign. Correlation ≠ causation (shared trends and confounders create spurious links).

## Classical tests (when to use)

| Question | Tool |
| --- | --- |
| Flexible test under randomization | Permutation / sign-flip |
| Two independent means (modest n) | Two-sample t (Welch if variances differ) |
| Three+ group means | One-way ANOVA (F) |
| Two categorical variables | χ² independence (Fisher if tiny counts) |
| Size a study | n from MDE, variability, α, power |

Degrees of freedom subtract parameters estimated from the same data (e.g. one-sample t uses \(n-1\)).

## Regression checklist

- Residual = \(y - \hat{y}\); OLS minimizes squared residuals.
- Dummies: drop a baseline level; watch multicollinearity and confounding.
- Confidence interval = mean response; **prediction interval** is wider (includes noise).
- Red flags: curved residuals, fan shape (heteroskedasticity), influential points, far extrapolation.

## Classification metrics

| Metric | Formula | Use when |
| --- | --- | --- |
| Precision | TP / (TP + FP) | False positives are costly |
| Recall | TP / (TP + FN) | Misses are costly |
| Specificity | TN / (TN + FP) | Correct negatives matter |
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
