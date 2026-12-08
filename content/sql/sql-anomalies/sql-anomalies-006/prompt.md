Build a **1/20 sample** of users with `user_id % 20 = 0` (stable modulo sample).

Return one row:

- `sample_users` — count in the sample
- `all_users` — total users
- `sample_pct` — `100 * sample_users / all_users`, 2 decimals
