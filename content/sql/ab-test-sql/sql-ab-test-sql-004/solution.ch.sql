WITH assigned AS (
  SELECT install_id, variant, assigned_at
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
rev AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0) AS revenue_7d
  FROM assigned a
  LEFT JOIN purchases p
    ON p.install_id = a.install_id
   AND p.is_refunded = 0
   AND p.purchased_at >= a.assigned_at
   AND p.purchased_at < a.assigned_at + INTERVAL 7 DAY
  GROUP BY a.install_id, a.variant
)
SELECT
  variant,
  count() AS assigned,
  round(sum(revenue_7d), 2) AS revenue_7d,
  round(sum(revenue_7d) / count(), 4) AS arpi_7d
FROM rev
GROUP BY variant;
