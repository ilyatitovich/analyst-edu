WITH daily AS (
  SELECT
    toStartOfDay(started_at) AS d,
    uniqExact(user_id) AS dau
  FROM sessions
  WHERE started_at >= '2025-03-01'
    AND started_at < '2025-04-01'
  GROUP BY d
),
monthly AS (
  SELECT uniqExact(user_id) AS mau
  FROM sessions
  WHERE started_at >= '2025-03-01'
    AND started_at < '2025-04-01'
)
SELECT round(100.0 * (SELECT avg(dau) FROM daily) / (SELECT mau FROM monthly), 2) AS stickiness_pct;
