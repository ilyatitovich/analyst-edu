SELECT COALESCE(SUM(mrr), 0) AS mrr
FROM subscriptions
WHERE status = 'active';
