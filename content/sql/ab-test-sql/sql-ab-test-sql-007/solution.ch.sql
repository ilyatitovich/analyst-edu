WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
per_install AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0) AS rev
  FROM assigned a
  LEFT JOIN purchases p ON p.install_id = a.install_id AND p.is_refunded = 0
  GROUP BY a.install_id, a.variant
),
cut AS (
  SELECT quantileExact(0.99)(rev) AS p99 FROM per_install
),
kept AS (
  SELECT p.*
  FROM per_install p
  CROSS JOIN cut c
  WHERE p.rev <= c.p99
)
SELECT
  variant,
  count() AS kept,
  round(sum(rev), 2) AS revenue,
  round(sum(rev) / count(), 4) AS arpi
FROM kept
GROUP BY variant;
