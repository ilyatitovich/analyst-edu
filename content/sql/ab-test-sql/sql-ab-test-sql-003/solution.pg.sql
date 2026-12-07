WITH counts AS (
  SELECT variant, count(*) AS observed
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
  GROUP BY variant
),
totals AS (
  SELECT variant, observed, sum(observed) OVER () / 2.0 AS expected
  FROM counts
)
SELECT
  variant,
  observed::bigint AS observed,
  round(expected, 2) AS expected,
  round(power(observed - expected, 2) / expected, 2) AS chi_sq_part
FROM totals
ORDER BY variant;
