SELECT count(*)::bigint AS n
FROM orders
WHERE status = 'completed'
  AND ordered_at >= '2025-10-01'
  AND ordered_at < '2026-01-01';
