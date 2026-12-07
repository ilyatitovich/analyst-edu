SELECT
  CASE WHEN country = 'US' THEN 'US' ELSE 'international' END AS user_group,
  count(*)::bigint AS user_count
FROM users
GROUP BY user_group;
