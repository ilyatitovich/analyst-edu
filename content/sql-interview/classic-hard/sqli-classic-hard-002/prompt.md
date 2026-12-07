For `user_id` between 1 and 20, assign a `session_id` per user that increments when the gap from the previous event is >= 30 minutes.
Return `event_id`, `user_id`, `event_at`, `session_id` (session_id unique per user starting at 1 in time order).
