For each install attributed to the `influencer` campaign, find the session in which the **highest `level_reached`** was achieved.

If an install reached its highest level in several sessions, pick the one with the earliest `started_at` (then the smaller `session_id`).

Return columns:

- `install_id`
- `session_id`
- `level_reached`

Installs with no sessions are not returned. Row order does not matter.
