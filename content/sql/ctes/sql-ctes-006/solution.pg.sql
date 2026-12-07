WITH net_purchases AS (
  SELECT install_id, amount_usd
  FROM purchases
  WHERE NOT is_refunded
)
SELECT
  install_id,
  COUNT(*)::bigint AS purchase_count,
  SUM(amount_usd) AS revenue_usd
FROM net_purchases
GROUP BY install_id;
