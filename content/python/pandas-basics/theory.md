# Pandas basics

Inspect grain and dtypes before you filter or reduce. `count` is nonmissing observations; `nunique` is distinct entities; `value_counts` ranks label frequency.

## Selection habits

- Prefer `.loc` masks over chained indexing when you assign.
- Boolean filters need `&` / `|` with parentheses—not Python `and` / `or`.
- `rank` orders values within the current frame (or a filtered subset); dense rank keeps ties on the same place.

## Alignment

Series arithmetic matches **index labels**, not row position. When you add a group mean Series back to detail rows, reindex by the row keys (or use `groupby(...).transform`) so each row gets its own group's statistic.

**Practice.** Count nonmissing values, find the modal category, and rank extremes before joining or grouping.
