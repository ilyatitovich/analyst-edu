WITH buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE NOT is_refunded
)
SELECT
  a.variant,
  count(*)::bigint AS purchasers
FROM ab_assignments a
JOIN buyers b ON b.install_id = a.install_id
WHERE a.experiment_id = 'paywall_v3'
GROUP BY a.variant
ORDER BY a.variant;
