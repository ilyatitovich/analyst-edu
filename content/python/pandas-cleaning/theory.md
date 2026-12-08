# Cleaning messy tables

Missingness, duplicates, labels, bins, and indicators are separate decisions. State the business key and how null keys participate before you drop or fill.

## Missing and duplicates

- `isna` / `notna` test absence; never compare to `np.nan` with `==`.
- `dropna(subset=...)` limits which columns must be complete.
- `duplicated` marks repeats beyond the first; decide whether repeated null keys count as equal.

## Fill, map, bins

- `fillna` with a constant is blunt; a **group median via `transform`** preserves segment structure.
- `map` / `replace` standardize codes; normalize text with `str.strip` / `str.lower` first.
- `cut` is equal-width bins; `qcut` is equal-count (quantile) bins. Name the rule when you filter “outliers” (for example keep the 5th–95th percentile fence).

## Indicators and strings

- `get_dummies` turns categories into 0/1 columns for models and crosstabs.
- Vectorized `str` methods (and light regex via `str.contains`) beat per-row Python loops on large frames.
- Treat Categorical as ordered or memory-efficient labels when a column has few repeated strings—not as a required dtype for every groupby.

**Practice.** Count missing keys, dedupe pairs, fill within groups, bin with `qcut`, and build dummy columns.
