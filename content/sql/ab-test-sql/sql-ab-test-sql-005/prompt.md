For `paywall_v3`, compute ARPI after **capping** per-install non-refunded purchase totals at **50** USD (values above 50 become 50). Include assigned installs with zero purchases as 0.

Return:

- `variant`
- `assigned`
- `capped_revenue` — sum of capped per-install totals, rounded to 2 decimals
- `capped_arpi` — `capped_revenue / assigned`, rounded to 4 decimals

Row order does not matter.
