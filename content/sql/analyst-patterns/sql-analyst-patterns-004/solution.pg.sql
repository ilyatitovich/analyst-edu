WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
)
SELECT to_char(d, 'YYYY-MM-DD') AS gap_day
FROM calendar
WHERE d NOT IN (
  SELECT ordered_at::date
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
)
ORDER BY d;
