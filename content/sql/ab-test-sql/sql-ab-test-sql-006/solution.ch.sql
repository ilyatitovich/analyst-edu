WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
first_session AS (
  SELECT install_id, min(toDate(started_at)) AS first_day
  FROM sessions
  GROUP BY install_id
),
buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE is_refunded = 0
),
same_day AS (
  SELECT DISTINCT p.install_id
  FROM purchases p
  JOIN first_session f ON f.install_id = p.install_id
  WHERE p.is_refunded = 0
    AND toDate(p.purchased_at) = f.first_day
)
SELECT
  a.variant,
  count() AS assigned,
  countIf(b.install_id IS NOT NULL) AS buyers,
  countIf(s.install_id IS NOT NULL) AS same_day_first_session_buyers,
  round(100.0 * countIf(b.install_id IS NOT NULL) / count(), 2) AS buyer_rate,
  round(100.0 * countIf(s.install_id IS NOT NULL) / count(), 2) AS same_day_rate
FROM assigned a
LEFT JOIN buyers b ON b.install_id = a.install_id
LEFT JOIN same_day s ON s.install_id = a.install_id
GROUP BY a.variant;
