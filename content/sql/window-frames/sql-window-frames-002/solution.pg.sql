WITH s AS (
  SELECT
    session_id,
    user_id,
    started_at,
    LEAD(session_id, 1, 0) OVER w AS next_session_id,
    LEAD(started_at, 1, started_at) OVER w AS next_started_at
  FROM sessions
  WHERE user_id <= 20
  WINDOW w AS (PARTITION BY user_id ORDER BY started_at, session_id)
)
SELECT
  session_id,
  user_id,
  EXTRACT(EPOCH FROM (next_started_at - started_at))::bigint AS seconds_to_next_session
FROM s
WHERE next_session_id <> 0;
