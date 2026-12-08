WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
),
daily AS (
  SELECT ordered_at::date AS d, count(*)::bigint AS cancelled
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
filled AS (
  SELECT c.d, coalesce(daily.cancelled, 0)::bigint AS cancelled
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
  to_char(d, 'YYYY-MM-DD') AS day,
  cancelled,
  round(avg_prior_7::numeric, 2) AS avg_prior_7,
  round((cancelled / avg_prior_7)::numeric, 3) AS ratio
FROM scored
WHERE avg_prior_7 IS NOT NULL
  AND cancelled > 2.0 * avg_prior_7;
