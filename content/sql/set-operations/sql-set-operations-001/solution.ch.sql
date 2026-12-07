SELECT uniqExact(user_id) AS user_count
FROM (
  SELECT user_id FROM orders
  UNION DISTINCT
  SELECT user_id FROM sessions
);
