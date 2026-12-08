WITH stats AS (
  SELECT
    percentile_cont(0.25) WITHIN GROUP (ORDER BY price) AS q1,
    percentile_cont(0.75) WITHIN GROUP (ORDER BY price) AS q3
  FROM items
),
fences AS (
  SELECT
    q1,
    q3,
    (q3 - q1) AS iqr,
    q1 - 1.5 * (q3 - q1) AS low_fence,
    q3 + 1.5 * (q3 - q1) AS high_fence
  FROM stats
)
SELECT
  round(f.q1::numeric, 2) AS q1,
  round(f.q3::numeric, 2) AS q3,
  round(f.iqr::numeric, 2) AS iqr,
  round(f.low_fence::numeric, 2) AS low_fence,
  round(f.high_fence::numeric, 2) AS high_fence,
  (SELECT count(*) FROM items i WHERE i.price < f.low_fence OR i.price > f.high_fence)::bigint AS outlier_count
FROM fences f;
