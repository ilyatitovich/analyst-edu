For experiment `paywall_v3`, compute **time-boxed** revenue: only non-refunded purchases with `purchased_at` in the half-open window `[assigned_at, assigned_at + 7 days)`.

Return per variant:

- `variant`
- `assigned` — assigned installs
- `revenue_7d` — sum of `amount_usd` in the window (0 for installs with no qualifying purchase)
- `arpi_7d` — `revenue_7d / assigned`, rounded to 4 decimals

Include installs with zero revenue in the denominator. Row order does not matter.
