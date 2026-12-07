WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
)
SELECT formatDateTime(d, '%Y-%m-%d') AS gap_day
FROM calendar
WHERE d NOT IN (
  SELECT toDate(ordered_at)
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
)
ORDER BY d;
