As a simple sessionization proxy, find user-days in **2025** (`started_at` from 2025-01-01 up to but not including 2026-01-01) where a user had **two or more sessions on the same UTC day**.

Return columns:

- `user_id`
- `session_day` — the day as text in `YYYY-MM-DD` format
- `sessions` — number of sessions that user had that day

Row order does not matter.
