Return the users from Germany (`country = 'DE'`) who have **at least one session on a `tablet` device** (`sessions.device = 'tablet'`).

In Postgres write this with a correlated `EXISTS` subquery. (ClickHouse 24.8 cannot run correlated subqueries, so the ClickHouse reference uses a semi-join via `IN`; the result is the same.)

Return columns `user_id` and `email`. Each user must appear once. Row order does not matter.
