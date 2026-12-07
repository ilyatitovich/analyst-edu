SELECT
  u.country,
  count(*)::bigint AS order_count
FROM orders o
JOIN users u ON u.user_id = o.user_id
GROUP BY u.country;
