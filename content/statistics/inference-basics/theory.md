# Inference basics

Inference turns a sample into statements about a population — with explicit uncertainty.

## Confidence intervals

A 95% confidence **procedure** covers the fixed parameter in about 95% of repeated samples under its assumptions. It does **not** mean “95% probability this one interval contains the parameter” in the frequentist reading.

Standard error of a mean: \(\mathrm{SE} = s / \sqrt{n}\).

## P-values

A p-value measures how extreme the observed result is **under the null model**. It is not \(P(H_0 \mid \text{data})\), not effect size, and not “probability we are wrong.”

## Design beats row count

- Dependent sessions within users need **cluster** thinking (resample users, not rows).
- Selection / nonresponse bias is not cured by larger n.
- Statistical detectability ≠ practical importance — compare intervals to decision thresholds.

Further reading: *Practical Statistics for Data Scientists*, Chapters 2–3.
