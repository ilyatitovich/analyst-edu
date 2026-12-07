**Project step 4 of 4 — ecommerce funnel.**

Combine steps 1-3 into one summary row with columns:

- `users_with_session` — distinct users with a session
- `users_with_order` — session users with any order
- `users_with_completed` — session users with a completed order
- `session_to_order_pct` — `100 * users_with_order / users_with_session`, rounded to 2 decimals
- `order_to_completed_pct` — `100 * users_with_completed / users_with_order`, rounded to 2 decimals
