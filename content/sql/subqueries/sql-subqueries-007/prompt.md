Return the items that **never appear in `order_items`** (no order line of any status references them).

In Postgres write this with `NOT EXISTS`. (ClickHouse 24.8 has no correlated subqueries, so the ClickHouse reference uses `NOT IN`.)

Return columns `item_id` and `name`. Row order does not matter.
