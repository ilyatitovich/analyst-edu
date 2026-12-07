Take sessions of installs with `install_id <= 100`. Within each install, order sessions by `started_at` (ties by `session_id`) and show the `duration_sec` of the **previous** session. An install's first session has no previous one: use `0`.

Return columns `session_id`, `install_id`, `duration_sec`, and `prev_duration_sec`. Row order does not matter.
