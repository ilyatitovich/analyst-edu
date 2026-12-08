# Merge and reshape

Check key uniqueness before joining. A one-row-per-group lookup joined to many detail rows must not multiply the details (`validate="many_to_one"` catches mistakes early).

## Joins

- `join` / `merge` on keys; choose `how="left"` when the left grain must be preserved and missing matches are informative.
- After a left merge, count nulls on the lookup columns to quantify unmatched rows.

## Stack and reshape

- `pd.concat([...], ignore_index=True)` stacks equally shaped extracts vertically—collect frames and concatenate once.
- `pivot_table` aggregates when index–column pairs can repeat; `melt` moves wide measure columns into long `variable` / `value` rows.

**Practice.** Join a group benchmark, left-merge a partial lookup, concatenate slices, pivot totals, and melt min/max summaries.
