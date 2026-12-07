SELECT
  status,
  count(*)::bigint AS subscriptions,
  count(*) FILTER (WHERE ended_at IS NULL)::bigint AS open_ended
FROM subscriptions
GROUP BY status
ORDER BY status;
