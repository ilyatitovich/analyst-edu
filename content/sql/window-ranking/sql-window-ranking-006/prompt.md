Look only at accounts in the `'fintech'` industry (`accounts.industry`). For each such account, sum `mrr` over its **active** subscriptions (`status = 'active'`). Rank these accounts by that total, highest first, with `RANK()`. Accounts with equal totals share a rank.

Return columns `account_id`, `total_mrr`, and `mrr_rank`. Accounts with no active subscription are not returned. Row order does not matter.
