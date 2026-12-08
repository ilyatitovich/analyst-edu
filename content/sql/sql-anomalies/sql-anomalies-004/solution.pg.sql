WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
),
active AS (
  SELECT DISTINCT ordered_at::date AS d
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
)
SELECT to_char(c.d, 'YYYY-MM-DD') AS day
FROM calendar c
LEFT JOIN active a ON a.d = c.d
WHERE a.d IS NULL;
