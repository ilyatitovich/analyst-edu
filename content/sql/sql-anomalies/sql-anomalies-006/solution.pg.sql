SELECT
  count(*) FILTER (WHERE user_id % 20 = 0)::bigint AS sample_users,
  count(*)::bigint AS all_users,
  round(100.0 * count(*) FILTER (WHERE user_id % 20 = 0) / count(*), 2) AS sample_pct
FROM users;
