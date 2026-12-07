SELECT
  formatDateTime(toStartOfDay(ordered_at), '%Y-%m-%d') AS order_day,
  count() AS orders
FROM orders
WHERE ordered_at >= '2025-01-01'
  AND ordered_at < '2025-02-01'
GROUP BY order_day
ORDER BY order_day;
