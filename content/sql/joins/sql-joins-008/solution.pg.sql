SELECT
  i.platform,
  count(*)::bigint AS purchase_count,
  count(DISTINCT p.install_id)::bigint AS buyer_count,
  sum(p.amount_usd) AS revenue_usd
FROM purchases p
JOIN installs i ON i.install_id = p.install_id
WHERE NOT p.is_refunded
GROUP BY i.platform;
