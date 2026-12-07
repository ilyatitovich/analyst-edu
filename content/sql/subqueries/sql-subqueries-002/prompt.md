Return the users who have **at least one refunded order** (`orders.status = 'refunded'`). Use a subquery with `IN`.

Return columns `user_id` and `email`. Each user must appear once. Row order does not matter.
