WITH buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE is_refunded = 0
)
SELECT
  a.variant AS variant,
  count() AS purchasers
FROM ab_assignments AS a
INNER JOIN buyers AS b ON b.install_id = a.install_id
WHERE a.experiment_id = 'paywall_v3'
GROUP BY a.variant
ORDER BY a.variant;
