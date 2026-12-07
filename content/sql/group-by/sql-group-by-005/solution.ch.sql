SELECT
  u.country AS country,
  count() AS order_count
FROM orders o
JOIN users u ON u.user_id = o.user_id
GROUP BY u.country;
