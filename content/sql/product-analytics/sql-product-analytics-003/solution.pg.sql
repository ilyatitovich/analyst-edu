WITH daily AS (
  SELECT
    date_trunc('day', started_at) AS d,
    count(DISTINCT user_id) AS dau
  FROM sessions
  WHERE started_at >= '2025-03-01'
    AND started_at < '2025-04-01'
  GROUP BY 1
),
monthly AS (
  SELECT count(DISTINCT user_id) AS mau
  FROM sessions
  WHERE started_at >= '2025-03-01'
    AND started_at < '2025-04-01'
)
SELECT round(100.0 * (SELECT avg(dau) FROM daily) / (SELECT mau FROM monthly), 2) AS stickiness_pct;
