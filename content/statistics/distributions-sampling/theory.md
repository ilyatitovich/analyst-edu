# Distributions and sampling

A **sampling distribution** is the distribution of a statistic across repeated samples — not the raw data histogram.

## Named distributions analysts use

| Family | Typical use |
| --- | --- |
| Bernoulli / Binomial | Conversion indicators and success counts |
| Normal | Approximate sampling distributions of means (CLT) |
| Student’s t | Mean inference with estimated σ and modest n |
| Chi-square | Squared standardized normals; Pearson contingency stats |
| F | Ratios of variance estimates; ANOVA mean squares |
| Poisson | Rare event counts in a fixed window (mean ≈ variance) |
| Exponential | Memoryless continuous waiting times |

## Practical rules

- **CLT**: averages of i.i.d. finite-variance draws become roughly normal as n grows.
- **Long tails**: means are unstable — prefer robust summaries or transforms.
- **QQ plots**: curvature vs a normal reference diagnoses heavy tails or skew.
- **Bootstrap**: resample units and recompute the statistic when analytic SEs are awkward.
- More i.i.d. samples reduce **variance**, not bias from a broken frame.

Further reading: *Practical Statistics for Data Scientists*, Chapter 2.
