SELECT count(*)::bigint AS user_count
FROM (
  SELECT user_id FROM orders
  INTERSECT
  SELECT user_id FROM sessions
) t;
