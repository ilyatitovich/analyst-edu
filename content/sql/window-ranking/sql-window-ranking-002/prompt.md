Number every user with `ROW_NUMBER()` in order of `signup_at` (earliest = 1). If two users signed up at the same moment, the lower `user_id` comes first.

Return columns `user_id` and `signup_number`. Row order does not matter.
