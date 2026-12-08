WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
first_session AS (
  SELECT DISTINCT ON (install_id) install_id, started_at::date AS first_day
  FROM sessions
  ORDER BY install_id, started_at, session_id
),
buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE is_refunded = false
),
same_day AS (
  SELECT DISTINCT p.install_id
  FROM purchases p
  JOIN first_session f ON f.install_id = p.install_id
  WHERE p.is_refunded = false
    AND p.purchased_at::date = f.first_day
)
SELECT
  a.variant,
  count(*)::bigint AS assigned,
  count(*) FILTER (WHERE b.install_id IS NOT NULL)::bigint AS buyers,
  count(*) FILTER (WHERE s.install_id IS NOT NULL)::bigint AS same_day_first_session_buyers,
  round(100.0 * count(*) FILTER (WHERE b.install_id IS NOT NULL) / count(*), 2) AS buyer_rate,
  round(100.0 * count(*) FILTER (WHERE s.install_id IS NOT NULL) / count(*), 2) AS same_day_rate
FROM assigned a
LEFT JOIN buyers b ON b.install_id = a.install_id
LEFT JOIN same_day s ON s.install_id = a.install_id
GROUP BY a.variant;
