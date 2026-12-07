SELECT
  variant,
  count(*)::bigint AS assigned
FROM ab_assignments
WHERE experiment_id = 'paywall_v3'
GROUP BY variant
ORDER BY variant;
