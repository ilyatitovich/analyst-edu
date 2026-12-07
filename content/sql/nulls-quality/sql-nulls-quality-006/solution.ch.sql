SELECT
  count() AS total_sessions,
  count(ended_at) AS sessions_with_end,
  count() - count(ended_at) AS missing_end
FROM sessions;
