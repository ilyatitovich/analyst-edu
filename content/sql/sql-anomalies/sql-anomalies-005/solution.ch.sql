WITH stats AS (
  SELECT
    quantileExact(0.05)(price) AS p05,
    quantileExact(0.95)(price) AS p95,
    avg(price) AS avg_raw
  FROM items
)
SELECT
  round(s.p05, 2) AS p05,
  round(s.p95, 2) AS p95,
  round(s.avg_raw, 2) AS avg_raw,
  round(avg(least(greatest(i.price, s.p05), s.p95)), 2) AS avg_winsorized
FROM items i
CROSS JOIN stats s
GROUP BY s.p05, s.p95, s.avg_raw;
