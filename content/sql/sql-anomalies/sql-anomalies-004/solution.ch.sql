WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
),
active AS (
  SELECT DISTINCT toDate(ordered_at) AS d
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
)
SELECT formatDateTime(c.d, '%Y-%m-%d') AS day
FROM calendar c
LEFT JOIN active a ON a.d = c.d
WHERE a.d IS NULL;
