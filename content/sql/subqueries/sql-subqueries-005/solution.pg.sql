SELECT account_id, mrr
FROM subscriptions
WHERE status = 'active'
  AND mrr > (
    SELECT AVG(mrr)
    FROM subscriptions
    WHERE status = 'active'
  );
