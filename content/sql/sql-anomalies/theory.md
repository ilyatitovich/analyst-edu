# SQL anomalies and outliers

An anomaly is a value, count, or gap that looks different enough to investigate. SQL will not decide “fraud” for you; it surfaces candidates.

## sort-extremes

Start simple: `ORDER BY metric DESC LIMIT 20`. Extreme rows often explain themselves (test accounts, currency mistakes, logging bugs).

## iqr

The interquartile range is `Q3 - Q1`. A common fence is:

```text
low  = Q1 - 1.5 * IQR
high = Q3 + 1.5 * IQR
```

Postgres: `percentile_cont(0.25) WITHIN GROUP (ORDER BY x)`.  
ClickHouse: `quantileExact(0.25)(x)`.

## z-score

```text
z = (x - avg(x)) / nullif(stddev_samp(x), 0)
```

Values with `|z| > 3` are conventional flags. Skewed metrics make z-scores noisy — prefer percentiles then.

## frequency-spikes

Group by day / category and compare to a baseline (prior week average, overall mean). A count can be anomalous even when every individual value looks normal.

## absence

Missing days on a spine, sudden zeros, or a category that vanishes are anomalies of **absence**. Use a calendar or expected dimension list and anti-join.

## winsorize

| Move | When |
| --- | --- |
| Investigate | First response — check lineage and definitions |
| Drop | Confirmed bad rows that should not be in the population |
| Replace / cap (winsorize) | Keep the unit, shrink the tail for means |
| Rescale | Log / roots when the model needs less skew |

Never delete outliers solely because they move a KPI you like. Clamp with `least(greatest(x, p05), p95)`.

## sampling

Histograms (`width_bucket` / `floor(x / bin) * bin`), duplicate rates, and `mod(id, n) = 0` samples help size problems before a BI export. Drop identifier columns from analysis extracts when privacy matters. Aggregate in SQL when a BI tool would re-scan every raw row.
