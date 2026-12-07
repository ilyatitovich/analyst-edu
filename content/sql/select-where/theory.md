# SELECT and WHERE

Start every analysis by projecting the columns you need and filtering rows early.

```sql
SELECT column_a, column_b
FROM some_table
WHERE condition;
```

## Basics

- `SELECT` picks the columns (and expressions) in the output. Give computed columns an alias with `AS`.
- `FROM` names the table.
- `WHERE` keeps only the rows for which the condition is true. It runs **before** any aggregation.

Use aggregates without `GROUP BY` when you want a single summary over the filtered set:

```sql
SELECT count(*) AS n          -- ClickHouse: count()
FROM orders
WHERE status = 'completed';
```

## Filtering

Combine conditions with `AND`, `OR`, and `NOT`. `AND` binds tighter than `OR`, so use parentheses when you mix them:

```sql
WHERE platform = 'android'
  AND (campaign = 'organic' OR campaign IS NULL)
```

Handy operators: `=`, `<>` / `!=`, `<`, `<=`, `>`, `>=`, `IN (...)`, `BETWEEN a AND b` (inclusive on both ends), `LIKE 'abc%'`.

```sql
WHERE country IN ('US', 'GB', 'CA')
WHERE price BETWEEN 20 AND 40          -- 20 and 40 included
WHERE landing_page LIKE '/category/%'  -- % = any sequence of characters
WHERE industry NOT IN ('media', 'other')
```

For timestamps prefer a half-open range - it never misses or double-counts the boundary:

```sql
WHERE signup_at >= '2025-01-01'
  AND signup_at <  '2025-02-01'
```

## DISTINCT

`SELECT DISTINCT col` returns each value once.

## NULLs

`NULL` means "unknown", so `col = NULL` is never true. Use `IS NULL` / `IS NOT NULL`.

## Booleans differ by dialect

| Column | Postgres | ClickHouse |
| --- | --- | --- |
| `items.is_active` | `WHERE is_active` | `WHERE is_active = 1` |
| `purchases.is_refunded` | `WHERE NOT is_refunded` | `WHERE is_refunded = 0` |

Counting also differs: Postgres `count(*)::bigint`, ClickHouse `count()`.
