# Statistical summaries in pandas

Report every statistic with its **unit of observation**. Sample dispersion uses \(n-1\) (`ddof=1`); the standard error of a mean scales with \(1/\sqrt{n}\).

## Common summaries

| Need | Typical pandas |
| --- | --- |
| Robust center | `median`, percentiles / `quantile` |
| Spread | `std(ddof=1)`, IQR = q75 − q25 |
| Precision of a mean | `sem()` ≈ `std() / sqrt(n)` |
| Relative dispersion | coefficient of variation `std / mean` |
| Rough 95% mean bound | `mean ± 1.96 * sem` (large-n normal approx) |

## Proportion tests (hand kata)

For two independent conversion rates, a **pooled two-proportion z-test** compares shares with a shared null proportion. Always state \(H_0\), the statistic, and the p-value — do not treat “significant” as “large effect.”

Use these summaries before jumping to modeling libraries. Deeper hypothesis design lives in the Statistics and A/B tracks.
