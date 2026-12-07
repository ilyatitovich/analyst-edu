# GROUP BY and HAVING

`GROUP BY` collapses rows that share the same key into one output row. Every column in `SELECT` must either be in `GROUP BY` or be wrapped in an aggregate.

## Basics

```sql
SELECT category, count(*) AS item_count   -- ClickHouse: count()
FROM items
WHERE is_active                           -- ClickHouse: is_active = 1
GROUP BY category;
```

Common aggregates: `count`, `sum`, `avg`, `min`, `max`. Use `round(avg(x), 2)` to keep averages tidy.

## Aggregates

- `count(*)` counts rows; `count(col)` skips NULLs; `count(DISTINCT col)` counts unique values (ClickHouse also has `uniqExact(col)`).
- Without `GROUP BY`, an aggregate returns one row for the whole table.

## WHERE vs HAVING

- `WHERE` filters **rows** before grouping.
- `HAVING` filters **groups** after aggregation, so it can reference aggregates.

```sql
SELECT category, count(*) AS n
FROM items
WHERE is_active
GROUP BY category
HAVING count(*) >= 10 AND avg(price) > 30;
```

Repeat the aggregate in `HAVING` instead of relying on the `SELECT` alias (Postgres does not allow it).

## Join then group

When the grouping key lives in another table, join first and group the joined rows:

```sql
SELECT u.country, count(*) AS order_count
FROM orders o
JOIN users u ON u.user_id = o.user_id
GROUP BY u.country;
```

Joins are covered in depth in the next skill; here you only need the inner `JOIN ... ON` form.
