Take the users who signed up in Q1 2025 (`signup_at` from `2025-01-01` inclusive up to, but not including, `2025-04-01`). Number them with `ROW_NUMBER()` in order of `signup_at` (earliest = 1). If two users signed up at the same moment, the lower `user_id` comes first.

Return columns `user_id` and `signup_number`. Row order does not matter.
