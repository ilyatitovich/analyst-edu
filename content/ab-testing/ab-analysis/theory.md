# Experiment analysis

Check SRM first, then estimate lifts with uncertainty. CUPED reduces variance using pre-experiment covariates. Report absolute and relative effects, not only p-values.

## Trust the contrast

1. Verify **assignment balance** and logging. An **SRM** means investigate — do not interpret lift.
2. Analyze by **intention to treat**: compare arms by original assignment, not by who engaged.
3. Match **uncertainty** to the randomization unit (sessions from one user are not independent).

## Effects and variance

- Report **absolute** lift (extra successes per eligible unit) and **relative** lift versus control, with the control baseline.
- **CUPED** / control variates use **pretreatment** predictors only. Post-treatment covariates can absorb part of the treatment effect.
- Unplanned **subgroups** are exploratory; validate on fresh data.
- An interval that covers both harm and a worthwhile benefit is **inconclusive** — failure to reject zero is not proof of equivalence.

When only a subset could experience the change, report both the **triggered** effect and the **overall** impact on all assigned users.

Further reading (concepts, not copied text): *Trustworthy Online Controlled Experiments* (Kohavi, Tang & Xu), Chapters 17–18 and 20–21.
