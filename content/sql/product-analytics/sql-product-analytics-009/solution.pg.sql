WITH firsts AS (
  SELECT user_id, min(ordered_at::date) AS first_day
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
),
cohort AS (
  SELECT user_id, first_day
  FROM firsts
  WHERE first_day >= date '2025-01-01' AND first_day < date '2025-07-01'
),
returned AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN orders o ON o.user_id = c.user_id
    AND o.status = 'completed'
    AND o.ordered_at::date > c.first_day
    AND o.ordered_at::date <= c.first_day + 90
)
SELECT
  (SELECT count(*) FROM cohort)::bigint AS cohort_size,
  (SELECT count(*) FROM returned)::bigint AS returned,
  round(100.0 * (SELECT count(*) FROM returned) / (SELECT count(*) FROM cohort), 2) AS returnship_pct;
