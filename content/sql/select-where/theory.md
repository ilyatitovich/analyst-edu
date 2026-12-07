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

## Expressions

A `SELECT` item can be any expression over the row, not only a bare column. Name every computed column with `AS`, otherwise the database invents a name like `?column?` or `multiply(quantity, unit_price)`.

```sql
SELECT order_id,
       quantity * unit_price          AS line_total,
       round(price * 0.8, 2)          AS sale_price,
       name || ' (' || category || ')' AS label
FROM ...
```

- Arithmetic: `+`, `-`, `*`, `/`. Usual precedence applies: `*` and `/` bind tighter than `+` and `-`, so use parentheses when in doubt.
- `round(x, 2)` rounds to 2 decimal places.
- `||` concatenates strings in both dialects (`concat(a, b, ...)` works too).
- Expressions also work inside aggregates: `sum(quantity * unit_price)`.

### Integer division differs by dialect

| Expression | Postgres | ClickHouse |
| --- | --- | --- |
| `90 / 60` | `1` (integer division truncates) | `1.5` (`/` always returns a float) |
| `90 / 60.0` | `1.5` | `1.5` |

In Postgres, make one side non-integer (`/ 60.0` or `::numeric`) before dividing two integers.

### Aliases cannot be used in WHERE

`WHERE` runs before `SELECT`, so in standard SQL (and Postgres) an alias defined in `SELECT` is not visible there. Repeat the expression instead:

```sql
SELECT quantity * unit_price AS line_total
FROM order_items
WHERE quantity * unit_price > 500;   -- not: WHERE line_total > 500
```

ClickHouse does allow aliases in `WHERE`, but repeating the expression works in both dialects.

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
