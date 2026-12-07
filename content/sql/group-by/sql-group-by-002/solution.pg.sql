SELECT
  status,
  count(*)::bigint AS order_count
FROM orders
GROUP BY status;
