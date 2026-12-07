SELECT
  status,
  count() AS subscriptions,
  countIf(ended_at IS NULL) AS open_ended
FROM subscriptions
GROUP BY status
ORDER BY status;
