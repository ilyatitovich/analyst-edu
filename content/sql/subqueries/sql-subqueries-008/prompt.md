Return every item whose `price` is strictly greater than the average `price` of the items **in the same category**.

Return columns `item_id`, `name`, `category`, and `price`. Row order does not matter.

*Postgres hint: a correlated scalar subquery works. ClickHouse 24.8 has no correlated subqueries — join to a derived table of per-category averages.*
