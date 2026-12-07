WITH buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE is_refunded = 0
)
SELECT
  variant,
  count() AS assigned,
  countIf(install_id IN (SELECT install_id FROM buyers)) AS purchasers,
  round(100.0 * countIf(install_id IN (SELECT install_id FROM buyers)) / count(), 2) AS conversion_pct
FROM ab_assignments
WHERE experiment_id = 'paywall_v3'
GROUP BY variant
ORDER BY variant;
