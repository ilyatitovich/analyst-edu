WITH active_subs AS (
  SELECT account_id, plan_id, mrr
  FROM subscriptions
  WHERE status = 'active'
)
SELECT
  p.plan_code,
  COUNT(*)::bigint AS active_subscriptions,
  SUM(a.mrr) AS total_mrr
FROM active_subs AS a
JOIN plans AS p ON p.plan_id = a.plan_id
GROUP BY p.plan_code;
