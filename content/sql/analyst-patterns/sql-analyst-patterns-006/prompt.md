For every user from country `AU`, find their **first completed order** (earliest `ordered_at` among orders with status `completed`; if tied, the smaller `order_id`).

Return columns:

- `user_id`
- `order_id` — id of that first completed order

Users without a completed order are not returned. Row order does not matter.
