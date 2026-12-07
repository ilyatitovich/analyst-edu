SELECT
  status,
  count() AS order_count
FROM orders
GROUP BY status;
