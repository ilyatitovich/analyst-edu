**Project step 4 of 4 — paywall_v3 readout.**

Using conversion as in step 2 (assigned installs with at least one non-refunded purchase), compute the lift of `treatment` versus `control`.

Return a single row with columns:

- `control_pct` — control conversion rate in percent
- `treatment_pct` — treatment conversion rate in percent
- `abs_lift_pp` — `treatment_pct - control_pct` (percentage points)
- `rel_lift_pct` — `100 * (treatment_pct - control_pct) / control_pct`

Round every column to 2 decimals (compute from unrounded rates, round at the end).
