WITH active_subs AS (
  SELECT account_id, plan_id, mrr
  FROM subscriptions
  WHERE status = 'active'
)
SELECT
  p.plan_code AS plan_code,
  count() AS active_subscriptions,
  sum(a.mrr) AS total_mrr
FROM active_subs AS a
INNER JOIN plans AS p ON p.plan_id = a.plan_id
GROUP BY p.plan_code;
