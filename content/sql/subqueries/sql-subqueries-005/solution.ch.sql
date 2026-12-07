SELECT account_id, mrr
FROM subscriptions
WHERE status = 'active'
  AND toFloat64(mrr) > (
    SELECT avg(mrr)
    FROM subscriptions
    WHERE status = 'active'
  );
