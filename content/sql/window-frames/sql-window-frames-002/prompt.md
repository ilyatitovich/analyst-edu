Take only sessions of users with `user_id <= 50` (a small sample). Within each user, order sessions by `started_at` (ties by `session_id`). For each session that **has a next session**, return the number of seconds between its `started_at` and the next session's `started_at`.

Return columns `session_id`, `user_id`, and `seconds_to_next_session`. A user's last session is not returned. Row order does not matter.
