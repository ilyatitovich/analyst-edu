# CASE and conditional aggregation

`CASE` is SQL's if/else. It returns one value per row.

## CASE expression

```sql
SELECT
  CASE
    WHEN price < 20 THEN 'low'
    WHEN price < 60 THEN 'mid'
    ELSE 'high'
  END AS price_bucket,
  count(*) AS item_count     -- ClickHouse: count()
FROM items
GROUP BY price_bucket;
```

- Branches are checked top to bottom; the first true `WHEN` wins, so order matters.
- Without `ELSE`, unmatched rows yield `NULL`.
- All branches should return the same type (all text, all numbers).
- You can `GROUP BY` the alias of the `CASE` expression.

Simple two-way form:

```sql
CASE WHEN country = 'US' THEN 'US' ELSE 'international' END
```

## Conditional aggregation

Put `CASE` **inside** an aggregate to compute several filtered totals in one pass:

```sql
SELECT
  sum(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_orders,
  sum(CASE WHEN status <> 'completed' THEN 1 ELSE 0 END) AS other_orders
FROM orders;
```

Use `ELSE 0` (not `NULL`) with `sum` so the result is never `NULL`. When summing money, keep the `ELSE` branch an integer `0`: ClickHouse cannot mix `Decimal` and floating-point literals in one `CASE`.

Compared with `WHERE`, conditional aggregation lets you keep the unfiltered total next to the filtered one.

## Labels from patterns

`LIKE 'paid%'` matches values that start with `paid`. Combine it with `CASE` to bucket many raw values into a few groups.

## Dialect notes

| Need | Postgres | ClickHouse |
| --- | --- | --- |
| Boolean column | `CASE WHEN is_refunded THEN ...` | `CASE WHEN is_refunded = 1 THEN ...` |
| Count rows | `count(*)::bigint` | `count()` |
| Distinct count | `count(DISTINCT x)` | `count(DISTINCT x)` or `uniqExact(x)` |
| Shortcut for conditional sums | `FILTER (WHERE ...)` | `sumIf(x, cond)` / `countIf(cond)` |

In these katas, stick to `CASE` so the same idea works in both engines.
