For `paywall_v3`, compute per-install non-refunded purchase totals (0 if none). Find the **99th percentile** of those totals across all assigned installs (Postgres: `percentile_cont(0.99)`; ClickHouse: `quantileExact(0.99)`).

Drop installs whose total is **strictly greater than** that percentile, then recompute ARPI on the remaining installs.

Return:

- `variant`
- `kept` — remaining installs
- `revenue` — sum of kept totals, 2 decimals
- `arpi` — `revenue / kept`, 4 decimals

Row order does not matter.
