SELECT
  to_char(date_trunc('day', ordered_at), 'YYYY-MM-DD') AS order_day,
  count(*)::bigint AS orders
FROM orders
WHERE ordered_at >= '2025-01-01'
  AND ordered_at < '2025-02-01'
GROUP BY 1
ORDER BY 1;
