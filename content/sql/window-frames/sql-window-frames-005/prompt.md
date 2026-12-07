Count `sessions` per calendar date (date part of `started_at`). For each date return the change versus the **previous row** in date order (`session_count` minus the previous count). The first date has no previous row: its change is `0`.

Return columns `session_date`, `session_count`, and `day_over_day_change`. Row order does not matter.
