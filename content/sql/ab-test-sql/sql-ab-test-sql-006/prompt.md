For `paywall_v3`, compare two conversion definitions per variant.

An install is a **buyer** if it has any non-refunded purchase.

An install is a **same-day-first-session buyer** if its earliest session's UTC calendar day equals the UTC day of at least one non-refunded purchase.

Return:

- `variant`
- `assigned`
- `buyers`
- `same_day_first_session_buyers`
- `buyer_rate` — `100 * buyers / assigned`, 2 decimals
- `same_day_rate` — `100 * same_day_first_session_buyers / assigned`, 2 decimals

Row order does not matter.
