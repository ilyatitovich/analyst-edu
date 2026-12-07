SELECT
  status,
  count() AS subscription_count
FROM subscriptions
GROUP BY status;
