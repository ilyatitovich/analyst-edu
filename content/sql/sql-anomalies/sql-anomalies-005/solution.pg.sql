WITH stats AS (
  SELECT
    percentile_cont(0.05) WITHIN GROUP (ORDER BY price) AS p05,
    percentile_cont(0.95) WITHIN GROUP (ORDER BY price) AS p95,
    avg(price) AS avg_raw
  FROM items
)
SELECT
  round(s.p05::numeric, 2) AS p05,
  round(s.p95::numeric, 2) AS p95,
  round(s.avg_raw::numeric, 2) AS avg_raw,
  round(avg(least(greatest(i.price, s.p05), s.p95))::numeric, 2) AS avg_winsorized
FROM items i
CROSS JOIN stats s
GROUP BY s.p05, s.p95, s.avg_raw;
