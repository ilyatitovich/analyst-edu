SELECT
  CASE WHEN p.monthly_price = 0 THEN 'free' ELSE 'paid' END AS tier,
  count() AS subscription_count
FROM subscriptions s
JOIN plans p ON p.plan_id = s.plan_id
WHERE s.status = 'active'
GROUP BY tier;
