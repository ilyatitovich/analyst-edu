Return the users who have placed **at least one completed order** (`orders.status = 'completed'`). Use a subquery with `IN`.

Return columns `user_id` and `email`. Each user must appear once. Row order does not matter.
