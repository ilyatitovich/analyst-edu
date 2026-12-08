# Classical hypothesis tests

Beyond “p < 0.05,” pick a procedure that matches the **design** and the **estimand**.

## Resampling

**Permutation tests** shuffle labels (or signs) under \(H_0\) and rebuild the null distribution of your statistic. They respect randomization with fewer parametric claims.

## Parametric workhorses

| Setting | Common tool |
| --- | --- |
| Two independent means, modest n | Two-sample t (Welch if variances differ) |
| Paired means | Paired t or sign-flip permutation |
| Three+ group means | One-way ANOVA (F test) |
| Two categorical variables | χ² test of independence (Fisher for tiny counts) |

**Degrees of freedom** subtract information spent estimating parameters (e.g. one-sample t uses \(n-1\)).

## Power and sample size

Treat **n** as a design input: fix α, desired power, variability, and minimum detectable effect (MDE), then solve for n. Do not peek until a stopping rule is planned.

Further reading: *Practical Statistics for Data Scientists*, Chapter 3.
