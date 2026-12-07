WITH net_purchases AS (
  SELECT install_id, amount_usd
  FROM purchases
  WHERE is_refunded = 0
)
SELECT
  install_id,
  count() AS purchase_count,
  sum(amount_usd) AS revenue_usd
FROM net_purchases
GROUP BY install_id;
