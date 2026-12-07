SELECT session_id, duration_sec, round(duration_sec / 60.0, 2) AS duration_min
FROM sessions
WHERE level_reached = 79
  AND duration_sec >= 1800;
