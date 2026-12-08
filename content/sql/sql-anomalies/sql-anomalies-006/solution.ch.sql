SELECT
  countIf(user_id % 20 = 0) AS sample_users,
  count() AS all_users,
  round(100.0 * countIf(user_id % 20 = 0) / count(), 2) AS sample_pct
FROM users;
