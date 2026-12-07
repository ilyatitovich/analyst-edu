SELECT uniqExact(account_id) AS churned_accounts
FROM subscriptions
WHERE status = 'churned';
