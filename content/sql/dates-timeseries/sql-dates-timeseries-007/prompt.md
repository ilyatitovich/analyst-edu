Compare user signups in **November 2025** with **December 2025**.

Return a single row with columns:

- `nov_signups` — users with `signup_at` in November 2025
- `dec_signups` — users with `signup_at` in December 2025
- `pct_change` — month-over-month change `100 * (dec - nov) / nov`, rounded to 2 decimals (negative if signups fell)
