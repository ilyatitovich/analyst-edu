SELECT
  uniqExactIf(account_id, status = 'churned') AS churned_accounts,
  uniqExact(account_id) AS total_accounts,
  round(
    100.0 * uniqExactIf(account_id, status = 'churned')
      / NULLIF(uniqExact(account_id), 0),
    2
  ) AS logo_churn_rate_pct
FROM subscriptions;
