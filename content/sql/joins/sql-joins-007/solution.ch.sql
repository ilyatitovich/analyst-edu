SELECT count() AS n
FROM accounts a
LEFT ANTI JOIN (
  SELECT account_id
  FROM subscriptions
  WHERE status = 'active'
) s ON s.account_id = a.account_id;
