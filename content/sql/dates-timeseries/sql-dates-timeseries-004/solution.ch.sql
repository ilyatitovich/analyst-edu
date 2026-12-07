WITH daily AS (
  SELECT
    toDate(started_at) AS d,
    count() AS n
  FROM sessions
  GROUP BY d
)
SELECT
  toDayOfWeek(d) AS weekday,
  round(avg(n), 2) AS avg_sessions
FROM daily
GROUP BY weekday
ORDER BY weekday;
