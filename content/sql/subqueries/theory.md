# Subqueries

A **subquery** is a `SELECT` nested inside another statement. It lets you answer a question in two steps — "what is the average?" then "who is above it?" — without leaving SQL.

## Scalar subqueries

A scalar subquery returns exactly **one row and one column**, so it can be used anywhere a single value fits, typically in `WHERE` or `HAVING`.

```sql
SELECT item_id, name, price
FROM items
WHERE price > (SELECT AVG(price) FROM items);
```

If a scalar subquery returns more than one row, the query fails. If it returns no rows, the value is `NULL` and the comparison is never true.

## `IN` and `NOT IN`

`IN (subquery)` keeps rows whose value appears in the subquery's single column.

```sql
SELECT user_id, email
FROM users
WHERE user_id IN (SELECT user_id FROM orders WHERE status = 'completed');
```

`NOT IN` is dangerous when the subquery column can contain `NULL`: one `NULL` makes the whole predicate unknown and **no** row is returned. Prefer `NOT EXISTS`, or make sure the column is `NOT NULL`.

## Derived tables (subquery in `FROM`)

A subquery in `FROM` acts as a temporary table and must have an alias. Use it to aggregate twice, e.g. the average of per-order totals:

```sql
SELECT AVG(t.total)
FROM (
  SELECT SUM(quantity * unit_price) AS total
  FROM order_items
  GROUP BY order_id
) AS t;
```

## `EXISTS` and `NOT EXISTS`

`EXISTS (subquery)` is true when the subquery returns **at least one row**; what it selects does not matter, so `SELECT 1` is the convention. It is usually *correlated*: the inner query refers to the outer row.

```sql
SELECT u.user_id
FROM users AS u
WHERE EXISTS (
  SELECT 1 FROM sessions AS s
  WHERE s.user_id = u.user_id AND s.device = 'tablet'
);
```

`NOT EXISTS` expresses an **anti-join**: rows with no match, such as items that were never ordered.

## Correlated subqueries

A correlated subquery is re-evaluated per outer row because it references outer columns:

```sql
SELECT i.item_id, i.price
FROM items AS i
WHERE i.price > (SELECT AVG(i2.price) FROM items AS i2 WHERE i2.category = i.category);
```

Correlated subqueries are easy to read but can be slow; the same result is often a join to a pre-aggregated derived table.

## Dialect notes

| Topic | PostgreSQL | ClickHouse 24.8 |
| --- | --- | --- |
| Scalar subquery | works | works |
| `IN` / `NOT IN` subquery | works | works |
| Correlated `EXISTS` / scalar subquery | works | **not supported** — use `IN` / `NOT IN` or join to a derived table |
| `AVG` of a `numeric`/`Decimal` | `numeric` | `Float64` — cast the decimal side (`toFloat64(price)`) before comparing |
| Boolean flags | `WHERE is_active` | `WHERE is_active = 1` |
| Count | `COUNT(*)::bigint` | `count()` |

In these katas the checker compares **results**, so the Postgres reference may use `EXISTS` while the ClickHouse reference uses the equivalent `IN`-based semi-join.
