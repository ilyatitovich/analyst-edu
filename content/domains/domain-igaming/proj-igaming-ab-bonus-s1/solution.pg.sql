SELECT
  variant,
  count(*)::bigint AS assigned,
  round(100.0 * count(*) / sum(count(*)) OVER (), 2) AS share_pct
FROM ab_assignments
WHERE experiment_id = 'welcome_bonus_v2'
GROUP BY variant
ORDER BY variant;
