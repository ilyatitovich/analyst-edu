SELECT count(*)::bigint AS n
FROM accounts a
LEFT JOIN subscriptions s
  ON s.account_id = a.account_id
 AND s.status = 'active'
WHERE s.subscription_id IS NULL;
