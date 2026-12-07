WITH daily AS (
  SELECT
    date_trunc('day', started_at)::date AS d,
    count(*) AS n
  FROM sessions
  GROUP BY 1
)
SELECT
  extract(isodow FROM d)::int AS weekday,
  round(avg(n), 2) AS avg_sessions
FROM daily
GROUP BY 1
ORDER BY 1;
