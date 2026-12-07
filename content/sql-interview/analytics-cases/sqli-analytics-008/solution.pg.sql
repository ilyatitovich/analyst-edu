SELECT count(DISTINCT account_id)::bigint AS churned_accounts
FROM subscriptions
WHERE status = 'churned';
