# A/B test SQL

An experiment readout is mostly careful counting. The order matters: **check the assignment first, then read outcomes.**

Data model in `mobile_game`: `ab_assignments (install_id, experiment_id, variant, assigned_at)` holds one row per assigned install; `purchases` holds revenue events.

## assignment-checks

Always filter to the experiment you are analysing — a table can hold many:

```sql
SELECT variant, count(*) AS assigned
FROM ab_assignments
WHERE experiment_id = 'paywall_v3'
GROUP BY variant;
```

Also confirm that each unit appears only once and that the variants are the ones you expect.

## srm

A **sample ratio mismatch** means the observed split differs from the intended split by more than chance. It usually signals a bug (bad redirect, bot filtering, delayed logging), and it invalidates the outcome numbers.

For a 50/50 design:

```
expected  = total_assigned / 2
chi_sq    = sum over variants of (observed - expected)^2 / expected
```

With two variants (1 degree of freedom) a statistic above about **3.84** is significant at the 5% level. Large experiments make tiny deviations significant, but the check is cheap — a share of 43/57 on 5,000 installs is not noise.

```sql
-- Postgres
SELECT variant, count(*) AS observed,
       sum(count(*)) OVER () / 2.0 AS expected
FROM ab_assignments WHERE experiment_id = 'paywall_v3' GROUP BY variant;
```

ClickHouse supports the same `sum(count()) OVER ()` form. Use `power(x, 2)` in Postgres and `pow(x, 2)` in ClickHouse.

## conversion

Conversion = converters / assigned units. The denominator is **everyone assigned**, including people who never did anything.

1. Build the set of converters once: `SELECT DISTINCT install_id FROM purchases WHERE NOT is_refunded` (ClickHouse: `is_refunded = 0`).
2. Count assigned installs per variant and, in the same pass, those in the converter set.

```sql
-- Postgres
count(*) FILTER (WHERE a.install_id IN (SELECT install_id FROM buyers))
-- ClickHouse
countIf(install_id IN (SELECT install_id FROM buyers))
```

Never join assignments to purchases and `count(*)` — an install with three purchases would count as three converters.

## revenue-per-user

Revenue per assigned install (ARPI) = total revenue / **assigned** installs, not / purchasers. It folds conversion and spend per buyer into one number. Build revenue and assignment counts in separate CTEs (each at its natural grain) and join them by variant to avoid fan-out.

In ClickHouse, divide after `toFloat64(...)` when you need exact rounded decimals.

## lift

Lift compares treatment to control:

```
absolute lift (pp) = treatment_rate - control_rate
relative lift (%)  = 100 * (treatment_rate - control_rate) / control_rate
```

Report both: "+0.5 percentage points" and "+6% relative" describe the same result. Compute from **unrounded** rates and round only in the final select. In ClickHouse, a select-list alias with the same name as a column used later in the same query can shadow it — give intermediate values different names (for example `c_pct`, `t_pct`).

## Reading the result

| Check | Healthy | Problem |
| --- | --- | --- |
| Assignment share | close to the design (50/50) | SRM — fix before trusting any metric |
| Conversion lift | meaningful and consistent with revenue | needs a significance test, not just SQL |
| Revenue per assigned install | agrees with the conversion story | conflicts hint at novelty or mix effects |

SQL gives you the counts; deciding whether a lift is *statistically* real needs a test (z-test, chi-square, confidence interval), which comes in the statistics track.

## time-box

Restrict outcomes to a fixed window after assignment, for example purchases in `[assigned_at, assigned_at + 7 days)`. Early and late assignees then get a comparable observation length, and novelty spikes are bounded.

## cap-outliers

A few heavy spenders can dominate mean revenue. **Cap** (winsorize) per-unit spend at a high percentile or fixed ceiling while keeping the unit in the denominator, or **drop** units above a percentile when they are out of scope. Capping shrinks the tail; dropping changes the population.

## first-exposure

First-session or same-day-as-first-session conversion answers a different question than “any purchase after assignment.” Say which exposure you mean — repeated sessions accumulate more chances to convert.

## Natural experiments and thresholds

A policy change or a sharp eligibility cutoff can act like assignment. Near a threshold, users just below and above are often similar except for the discontinuous offer. These designs still need careful controls; they are not a substitute for platform randomization.
