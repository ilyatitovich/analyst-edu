SELECT
  session_id,
  install_id,
  duration_sec,
  LAG(duration_sec, 1, 0) OVER (
    PARTITION BY install_id
    ORDER BY started_at, session_id
  ) AS prev_duration_sec
FROM sessions
WHERE install_id <= 100;
