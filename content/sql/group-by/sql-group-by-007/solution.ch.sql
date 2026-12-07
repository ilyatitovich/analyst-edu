SELECT
  p.plan_code AS plan_code,
  sum(s.mrr) AS total_mrr
FROM subscriptions s
JOIN plans p ON p.plan_id = s.plan_id
WHERE s.status = 'active'
GROUP BY p.plan_code;
