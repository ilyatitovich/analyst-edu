WITH buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE NOT is_refunded
)
SELECT
  a.variant,
  count(*)::bigint AS assigned,
  count(*) FILTER (WHERE a.install_id IN (SELECT install_id FROM buyers))::bigint AS purchasers,
  round(
    100.0 * count(*) FILTER (WHERE a.install_id IN (SELECT install_id FROM buyers)) / count(*),
    2
  ) AS conversion_pct
FROM ab_assignments a
WHERE a.experiment_id = 'paywall_v3'
GROUP BY a.variant
ORDER BY a.variant;
