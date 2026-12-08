WITH stats AS (
  SELECT avg(price) AS mu, stddevSamp(price) AS sigma FROM items
)
SELECT
  i.item_id,
  i.price,
  round((i.price - s.mu) / nullIf(s.sigma, 0), 3) AS z_score
FROM items i
CROSS JOIN stats s
WHERE abs((i.price - s.mu) / nullIf(s.sigma, 0)) > 3;
