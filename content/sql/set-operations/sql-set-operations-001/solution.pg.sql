SELECT count(*)::bigint AS user_count
FROM (
  SELECT user_id FROM orders
  UNION
  SELECT user_id FROM sessions
) t;
