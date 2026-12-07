For the `paywall_v3` experiment, count **purchasers** per variant.

A purchaser is an assigned install with **at least one non-refunded purchase** (`is_refunded` is false). For simplicity, count purchases at any time.

Return columns:

- `variant`
- `purchasers` — number of distinct purchaser installs

Row order does not matter.
