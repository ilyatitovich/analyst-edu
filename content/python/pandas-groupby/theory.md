# Grouped summaries

A grouped **reduction** yields one row per key. A **transform** broadcasts each group statistic back to the rows that contributed to it—same length as the original frame.

## Aggregation patterns

- `size` counts rows (including null measures); `count` on a column skips missing values.
- Named aggregation keeps intent clear: `.agg(avg=("amount", "mean"), n=("amount", "count"))`.
- Filter on the summary frame (for example groups with `n >= 5`) before reading a peak mean.

## Shares and crosstabs

- Share of group: `value / groupby(key)[value].transform("sum")`.
- `pd.crosstab(a, b)` counts combinations; use it when both axes are categorical (including a boolean cut of a measure).

Skip group-wise regression here—modeling skills own fitting and diagnostics.

**Practice.** Compare group sizes, peer means via transform, named multi-agg, and crosstab peaks.
