WITH stats AS (
  SELECT
    quantileExact(0.25)(price) AS q1,
    quantileExact(0.75)(price) AS q3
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
  round(f.q1, 2) AS q1,
  round(f.q3, 2) AS q3,
  round(f.iqr, 2) AS iqr,
  round(f.low_fence, 2) AS low_fence,
  round(f.high_fence, 2) AS high_fence,
  (SELECT count() FROM items i WHERE i.price < f.low_fence OR i.price > f.high_fence) AS outlier_count
FROM fences f;
