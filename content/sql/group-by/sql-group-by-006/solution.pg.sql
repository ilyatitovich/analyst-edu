SELECT
  status,
  count(*)::bigint AS subscription_count
FROM subscriptions
GROUP BY status;
