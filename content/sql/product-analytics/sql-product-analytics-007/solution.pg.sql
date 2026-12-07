WITH per_account AS (
  SELECT
    account_id,
    bool_or(status = 'churned') AS ever_churned
  FROM subscriptions
  GROUP BY account_id
)
SELECT
  count(*) FILTER (WHERE ever_churned)::bigint AS churned_accounts,
  count(*)::bigint AS total_accounts,
  round(100.0 * count(*) FILTER (WHERE ever_churned) / NULLIF(count(*), 0), 2) AS logo_churn_rate_pct
FROM per_account;
