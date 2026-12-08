WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
per_install AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0)::numeric AS rev
  FROM assigned a
  LEFT JOIN purchases p ON p.install_id = a.install_id AND p.is_refunded = false
  GROUP BY a.install_id, a.variant
)
SELECT
  variant,
  count(*)::bigint AS assigned,
  round(sum(least(rev, 50)), 2) AS capped_revenue,
  round(sum(least(rev, 50)) / count(*), 4) AS capped_arpi
FROM per_install
GROUP BY variant;
