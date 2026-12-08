WITH cohort AS (
  SELECT user_id, date_trunc('month', signup_at)::date AS cohort_month
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-04-01'
),
rev AS (
  SELECT
    c.user_id,
    c.cohort_month,
    coalesce(sum(oi.quantity * oi.unit_price), 0)::numeric AS revenue
  FROM cohort c
  LEFT JOIN orders o
    ON o.user_id = c.user_id
   AND o.status = 'completed'
   AND o.ordered_at >= c.cohort_month
   AND o.ordered_at < (c.cohort_month + interval '3 months')
  LEFT JOIN order_items oi ON oi.order_id = o.order_id
  GROUP BY c.user_id, c.cohort_month
)
SELECT
  to_char(cohort_month, 'YYYY-MM') AS cohort_month,
  count(*)::bigint AS cohort_size,
  round(avg(revenue), 2) AS avg_cum_revenue_m2
FROM rev
GROUP BY cohort_month;
