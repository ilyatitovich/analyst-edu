For every user from country `AU`, find their **most recent session** (latest `started_at`; if tied, the larger `session_id`).

Return columns:

- `user_id`
- `session_id` — the id of that latest session

Users with no sessions are not returned. Row order does not matter.
