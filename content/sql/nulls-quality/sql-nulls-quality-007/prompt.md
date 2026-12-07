Look at orders placed in the first three days of 2024 (`ordered_at` from 2024-01-01 up to but not including 2024-01-04), across all statuses.

For each user `country` that has at least one such order, return:

- `country`
- `completed_orders` — number of those orders with status `completed`
- `aov` — average order value of the **completed** orders (sum of `quantity * unit_price` over their lines, divided by the number of completed orders), rounded to 2 decimals

A country with orders but **no completed** ones must return `NULL` for `aov` — guard the division with `NULLIF`.

Row order does not matter.
