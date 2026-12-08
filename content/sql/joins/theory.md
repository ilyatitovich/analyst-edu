# JOINs

A join combines rows from two tables using a matching condition, usually a key: `orders.user_id = users.user_id`.

## Inner join

Returns only rows that match on both sides.

```sql
SELECT oi.order_id, i.name, oi.quantity
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id;
```

Always alias tables (`oi`, `i`) and qualify columns (`i.name`) - it avoids ambiguity when both tables share a column name.

Chain more tables by adding more `JOIN ... ON` clauses:

```sql
FROM subscriptions s
JOIN accounts a ON a.account_id = s.account_id
JOIN plans p    ON p.plan_id    = s.plan_id
```

## Join then aggregate

Join first, filter with `WHERE`, then `GROUP BY` the joined rows. Watch for fan-out: joining one order to many order lines multiplies rows, so count distinct keys when you need "how many orders/users".

## LEFT JOIN

Keeps every row from the left table. If nothing matches, the right-side columns are filled in:

- **Postgres**: right-side columns are `NULL`.
- **ClickHouse**: by default (`join_use_nulls = 0`) right-side columns get type defaults (`0`, `''`), **not** `NULL`.

Because of that, `WHERE right.id IS NULL` does not work reliably in ClickHouse.

## Anti-join (rows with no match)

"Users with no orders", "items never ordered":

```sql
-- Postgres
SELECT u.user_id
FROM users u
LEFT JOIN orders o ON o.user_id = u.user_id
WHERE o.order_id IS NULL;

-- ClickHouse
SELECT u.user_id
FROM users u
LEFT ANTI JOIN orders o ON o.user_id = u.user_id;
```

### Conditions on the right table

To ask "no **active** subscription", the filter belongs to the matching step, not to the final `WHERE`:

```sql
-- Postgres: put it in ON
LEFT JOIN subscriptions s
  ON s.account_id = a.account_id AND s.status = 'active'
WHERE s.subscription_id IS NULL

-- ClickHouse: pre-filter the right side
LEFT ANTI JOIN (SELECT account_id FROM subscriptions WHERE status = 'active') s
  ON s.account_id = a.account_id
```

Putting `s.status = 'active'` in `WHERE` after a `LEFT JOIN` silently turns it into an inner join.

## Self-joins

Join a table to itself using two aliases (for example, rows paired with other rows in the same table). Later skills use this for hierarchies and comparisons.

```sql
-- Employee + manager name (self-join)
SELECT e.emp_id, e.name AS employee_name, m.name AS manager_name
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id;
```

Use two aliases for the same table. An inner join drops rows with a NULL `manager_id` (roots of the tree). For "employees who earn more than their manager", compare `e.salary` to `m.salary` after the same join.

## NATURAL JOIN (avoid)

`NATURAL JOIN` matches columns that share names automatically. It is fragile: adding a column can silently change the join key. Prefer explicit `JOIN ... ON` (or `USING (col)`) so the match stays obvious in review.

