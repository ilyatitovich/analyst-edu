-- ClickHouse 24.8: leadInFrame with the full frame behaves like lead.
WITH s AS (
  SELECT
    session_id,
    user_id,
    started_at,
    leadInFrame(session_id, 1, 0) OVER w AS next_session_id,
    leadInFrame(started_at, 1, started_at) OVER w AS next_started_at
  FROM sessions
  WHERE user_id <= 50
  WINDOW w AS (
    PARTITION BY user_id
    ORDER BY started_at, session_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  )
)
SELECT
  session_id,
  user_id,
  dateDiff('second', started_at, next_started_at) AS seconds_to_next_session
FROM s
WHERE next_session_id != 0;
