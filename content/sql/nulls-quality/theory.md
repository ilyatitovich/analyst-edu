# NULLs and data quality

`NULL` means *unknown or missing*, not zero and not an empty string. It behaves differently from every other value, and most silent analytics bugs come from forgetting that.

## is-null

Any comparison with NULL yields *unknown*, and `WHERE` keeps only rows that are *true*:

```sql
WHERE ended_at = NULL     -- never true, matches nothing
WHERE ended_at IS NULL    -- correct
WHERE ended_at IS NOT NULL
```

The same applies to `<>`: `landing_page <> '/sale'` silently drops rows where `landing_page` is NULL. Add `OR landing_page IS NULL` if you want them.

## coalesce

`COALESCE(a, b, ...)` returns the first non-NULL argument. Use it to label missing values for reporting:

```sql
SELECT coalesce(landing_page, 'unknown') AS page, count(*) AS sessions
FROM sessions
GROUP BY page;
```

Because the expression is part of `GROUP BY`, all NULL rows collapse into one `unknown` group. In ClickHouse avoid giving the alias the same name as the source column (`... AS landing_page`) — the alias can shadow the column inside the same query.

## count-nulls

Aggregates skip NULLs, except `COUNT(*)`:

| Expression | Counts |
| --- | --- |
| `COUNT(*)` | every row |
| `COUNT(col)` | rows where `col IS NOT NULL` |
| `COUNT(DISTINCT col)` | distinct non-NULL values |
| `AVG(col)` | average over non-NULL values only |

So `COUNT(*) - COUNT(col)` is the number of missing values — a one-line completeness check. ClickHouse behaves the same for `count()` and `count(col)` on `Nullable` columns.

## null-rate

A data-quality metric is usually a **rate**: missing rows / total rows, per segment.

```sql
-- Postgres
round(100.0 * count(*) FILTER (WHERE landing_page IS NULL) / count(*), 2)
-- ClickHouse
round(100.0 * countIf(landing_page IS NULL) / count(), 2)
```

`100.0 *` forces decimal division. Break rates down by device, platform, or day — a rate that jumps for one segment points at an instrumentation bug.

## expected-nulls

Not every NULL is a defect. `subscriptions.ended_at` is NULL while a subscription is running. A good check compares NULLs with a **business rule**: `active` rows should be open-ended, `churned` rows should not. Count rule violations per group instead of just counting NULLs.

## nullif

`NULLIF(a, b)` returns NULL when `a = b`, otherwise `a`. It is the standard guard against division by zero:

```sql
sum(revenue) / NULLIF(count(*), 0)   -- NULL instead of an error
```

Behaviour differs by engine: Postgres raises `division by zero`; ClickHouse returns `inf` or `nan`. `NULLIF` makes both return NULL, which downstream tools handle gracefully.

## null-safe-division

When combining conditional aggregates, the denominator can be zero for small segments. Compute the numerator and denominator with the same filter, then divide through `NULLIF`:

```sql
sum(total) FILTER (WHERE status = 'completed')
  / NULLIF(count(*) FILTER (WHERE status = 'completed'), 0)
```

ClickHouse: `sumIf(total, status = 'completed') / nullIf(countIf(status = 'completed'), 0)`. Cast decimals with `toFloat64` if you need exact decimal rounding to match across engines.

## Checklist for any new table

1. `COUNT(*)` vs `COUNT(col)` for each nullable column.
2. Null rate per segment (device, platform, day).
3. Does the NULL pattern match a business rule?
4. Are you about to divide? Wrap the denominator in `NULLIF`.
