# CTEs (`WITH`)

A **common table expression** names a query so you can reference it like a table. It makes multi-step logic readable top to bottom.

```sql
WITH completed AS (
  SELECT order_id, user_id
  FROM orders
  WHERE status = 'completed'
)
SELECT COUNT(*) AS completed_orders
FROM completed;
```

A CTE exists only for the single statement that follows it.

## Multiple CTEs

Separate CTEs with commas. Each one can read the CTEs defined **before** it, so you can build a pipeline:

```sql
WITH completed AS (
  SELECT DATE(ordered_at) AS order_date
  FROM orders
  WHERE status = 'completed'
),
daily AS (
  SELECT order_date, COUNT(*) AS n_orders
  FROM completed
  GROUP BY order_date
)
SELECT AVG(n_orders) FROM daily;
```

Typical uses: pre-filter a big table once, aggregate in stages (aggregate of an aggregate), and compute independent building blocks (e.g. `session_user_ids` and `buyer_ids`) that you join at the end.

## CTE vs subquery

Results are the same; CTEs are about readability and reuse. A CTE can be referenced several times in the main query; a derived table must be repeated. Give CTEs descriptive names, and avoid reusing the name of a real table or output column.

## Recursive CTEs

`WITH RECURSIVE` lets a CTE refer to itself. It has an **anchor** (starting rows), `UNION ALL`, and a **recursive step** that reads the CTE. Always include a stopping condition.

```sql
WITH RECURSIVE seq AS (
  SELECT 1::bigint AS n
  UNION ALL
  SELECT n + 1 FROM seq WHERE n < 10
)
SELECT n FROM seq;
```

Each iteration sees only the rows produced by the previous one. You can carry extra columns (a running total, a depth counter) through the recursion. Common uses: number or date spines, walking hierarchies.

## Dialect notes

| Topic | PostgreSQL | ClickHouse 24.8 |
| --- | --- | --- |
| `WITH name AS (...)` | works | works |
| Chained CTEs | works | works |
| `WITH RECURSIVE` | works | works for simple cases; keep anchor and recursive columns the **same type** |
| Count | `COUNT(*)::bigint` | `count()` |
| Date from timestamp | `DATE(ts)` | `toDate(ts)` |
| Boolean flags | `NOT is_refunded` | `is_refunded = 0` |

In ClickHouse, write the anchor with explicit types (`toUInt64(1) AS n`) so the recursive branch (`n + 1`) has the identical type. Avoid `LEFT JOIN` anti-join patterns that rely on `NULL`: ClickHouse fills unmatched columns with type defaults unless `join_use_nulls` is on.
