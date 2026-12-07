-- count() is UInt64; cast to Int64 so a decrease does not wrap around.
WITH daily AS (
  SELECT
    toDate(started_at) AS session_date,
    toInt64(count()) AS session_count
  FROM sessions
  GROUP BY session_date
)
SELECT
  session_date,
  session_count,
  session_count - lagInFrame(session_count, 1, session_count) OVER (
    ORDER BY session_date
    ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING
  ) AS day_over_day_change
FROM daily;
