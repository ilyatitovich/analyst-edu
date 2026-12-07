Data quality check: what share of sessions has no `landing_page`, per device?

Return columns:

- `device`
- `null_rate_pct` — `100 * sessions with NULL landing_page / all sessions` for that device, rounded to 2 decimals

Row order does not matter.
