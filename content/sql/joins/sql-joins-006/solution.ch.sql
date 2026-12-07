SELECT
  s.subscription_id AS subscription_id,
  a.company_name AS company_name,
  p.name AS plan_name,
  s.status AS status
FROM subscriptions s
JOIN accounts a ON a.account_id = s.account_id
JOIN plans p ON p.plan_id = s.plan_id
WHERE p.plan_code = 'enterprise'
  AND a.industry = 'fintech';
