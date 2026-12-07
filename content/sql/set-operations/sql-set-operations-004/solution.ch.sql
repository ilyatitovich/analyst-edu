SELECT status, count() AS row_count
FROM (
  SELECT status FROM orders WHERE status = 'completed'
  UNION ALL
  SELECT status FROM orders WHERE status = 'cancelled'
)
GROUP BY status;
