SELECT
  i.platform AS platform,
  count() AS purchase_count,
  uniqExact(p.install_id) AS buyer_count,
  sum(p.amount_usd) AS revenue_usd
FROM purchases p
JOIN installs i ON i.install_id = p.install_id
WHERE p.is_refunded = 0
GROUP BY i.platform;
