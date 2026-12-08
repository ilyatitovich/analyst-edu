# Regression diagnostics

Never ship a regression decision without stress-testing assumptions.

## Intervals

- **Confidence interval** for the mean response at \(x_0\).
- **Prediction interval** for a new observation at \(x_0\) — wider, includes residual noise.

## Red flags

| Symptom | Concern |
| --- | --- |
| Curved residual vs fitted / x | Nonlinearity — add transforms or flexible terms |
| Fan-shaped residuals | Heteroskedasticity — classical SEs mislead |
| High leverage + big residual | Influential point — check sensitivity |
| Heavy-tailed residuals | t-based p-values may be fragile |

## Checklist

Linearity, independence (or modeled dependence), comparable variance, limited extrapolation, and whether coefficients answer the product question you care about.

Further reading: *Practical Statistics for Data Scientists*, Chapter 4 (diagnostics).
