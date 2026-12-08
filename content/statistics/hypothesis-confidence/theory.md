# Hypothesis tests and confidence intervals

## Hypotheses

- \(H_0\): skeptical baseline (no effect / no difference of interest).
- \(H_1\): the alternative you care about (one- or two-sided — pre-commit).

## Errors and power

| Error | Meaning |
| --- | --- |
| Type I | Reject true \(H_0\) (false positive); rate controlled by α |
| Type II | Miss a real effect (false negative) |
| Power | \(1 - \beta\): chance to detect a specified effect |

## Duality

For many estimands, a 95% CI excluding 0 roughly matches a two-sided test at α = 0.05 under the same assumptions.

## Discipline

- Multiple comparisons inflate false positives — pre-register a primary endpoint or adjust.
- Pair before/after data; analyze within-unit differences.
- One-sided tests are risky if the opposite direction would also change the decision.

Further reading: *Practical Statistics for Data Scientists*, Chapter 3.
