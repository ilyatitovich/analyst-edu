Cohort = signup week (date_trunc week of users.signup_at). Retained if the user has a session with started_at in [signup_at, signup_at + 7 days).
Return `cohort_week`, `cohort_size`, `retained_d7`, `retention_rate`.
