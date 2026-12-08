WITH stats AS (
  SELECT avg(price)::numeric AS mu, stddev_samp(price)::numeric AS sigma FROM items
)
SELECT
  i.item_id,
  i.price,
  round(((i.price - s.mu) / nullif(s.sigma, 0))::numeric, 3) AS z_score
FROM items i
CROSS JOIN stats s
WHERE abs((i.price - s.mu) / nullif(s.sigma, 0)) > 3;
