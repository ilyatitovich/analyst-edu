SELECT COUNT(*)::bigint AS n
FROM orders
WHERE ordered_at >= TIMESTAMP '2024-01-15'
  AND ordered_at < TIMESTAMP '2024-01-16';
