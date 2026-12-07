**Logo churn** counts accounts, not seats or MRR.

Using `subscriptions`:

- `churned_accounts` = distinct `account_id` with at least one row where `status = 'churned'`
- `total_accounts` = distinct `account_id` with any subscription
- `logo_churn_rate_pct` = `100 * churned_accounts / total_accounts`, rounded to 2 decimals

Return columns:

- `churned_accounts`
- `total_accounts`
- `logo_churn_rate_pct`

Row order does not matter.
