Build a small funnel with two CTEs:

- `session_user_ids`: distinct users with at least one row in `sessions`;
- `buyer_ids`: distinct users with at least one **completed** order.

Return one row with columns `session_users` (size of the first CTE), `buyers` (size of the second CTE), and `session_and_buyers` (users present in **both**).
