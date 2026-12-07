SELECT
  count(*)::bigint AS total_sessions,
  count(ended_at)::bigint AS sessions_with_end,
  (count(*) - count(ended_at))::bigint AS missing_end
FROM sessions;
