WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
),
daily AS (
  SELECT toDate(ordered_at) AS d, count() AS cancelled
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY d
),
filled AS (
  SELECT c.d, coalesce(daily.cancelled, 0) AS cancelled
  FROM calendar c
  LEFT JOIN daily ON daily.d = c.d
),
scored AS (
  SELECT
    d,
    cancelled,
    avg(cancelled) OVER (
      ORDER BY d
      ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING
    ) AS avg_prior_7
  FROM filled
)
SELECT
  formatDateTime(d, '%Y-%m-%d') AS day,
  cancelled,
  round(avg_prior_7, 2) AS avg_prior_7,
  round(cancelled / avg_prior_7, 3) AS ratio
FROM scored
WHERE avg_prior_7 IS NOT NULL
  AND cancelled > 2.0 * avg_prior_7;
