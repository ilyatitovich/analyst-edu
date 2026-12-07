# Window functions: ranking

A **window function** computes a value for each row using a set of related rows (its window) **without collapsing rows** like `GROUP BY` does.

```sql
SELECT item_id, price,
       RANK() OVER (ORDER BY price DESC) AS price_rank
FROM items;
```

- `PARTITION BY` splits rows into independent groups (optional).
- `ORDER BY` inside `OVER` defines the order used for ranking.

## `ROW_NUMBER`, `RANK`, `DENSE_RANK`

| Function | Ties | Example for values 100, 90, 90, 80 |
| --- | --- | --- |
| `ROW_NUMBER()` | arbitrary but unique numbers | 1, 2, 3, 4 |
| `RANK()` | same rank, **gaps** after ties | 1, 2, 2, 4 |
| `DENSE_RANK()` | same rank, **no gaps** | 1, 2, 2, 3 |

`ROW_NUMBER` is only deterministic if the `ORDER BY` is unique. Add a tie-breaker (an id) whenever the numbering matters:

```sql
ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC, item_id)
```

## Top-N per group

Window functions cannot appear in `WHERE` of the same `SELECT`, so rank in a subquery or CTE and filter outside:

```sql
WITH ranked AS (
  SELECT category, item_id, price,
         ROW_NUMBER() OVER (PARTITION BY category ORDER BY price DESC, item_id) AS rn
  FROM items
)
SELECT * FROM ranked WHERE rn <= 3;
```

Use `ROW_NUMBER` for "exactly N rows", `RANK`/`DENSE_RANK` when ties should all be kept.

## `NTILE(n)`

`NTILE(4)` splits ordered rows into 4 buckets of (almost) equal size. When the row count is not divisible by `n`, the first buckets get one extra row.

```sql
SELECT NTILE(4) OVER (ORDER BY price, item_id) AS price_tile, COUNT(*)
FROM items
GROUP BY 1;
```

## Ranking an aggregate

Aggregate first (CTE or subquery), then rank the aggregated rows:

```sql
WITH account_mrr AS (
  SELECT account_id, SUM(mrr) AS total_mrr FROM subscriptions WHERE status = 'active' GROUP BY account_id
)
SELECT account_id, total_mrr, RANK() OVER (ORDER BY total_mrr DESC) AS mrr_rank
FROM account_mrr;
```

## Dialect notes

| Topic | PostgreSQL | ClickHouse 24.8 |
| --- | --- | --- |
| `ROW_NUMBER`, `RANK`, `DENSE_RANK`, `NTILE` | same syntax | same syntax (write the names in lower case) |
| Frame clause on ranking functions | not allowed | not allowed |
| `QUALIFY` | not available | not available in 24.8 — filter in an outer query |
| Count | `COUNT(*)::bigint` | `count()` |
| Boolean flags | `NOT is_refunded` | `is_refunded = 0` |
