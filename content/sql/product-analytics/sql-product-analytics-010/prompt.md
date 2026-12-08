**Cumulative cohort revenue** through relative month 2.

Cohort users by signup month for signups in **2025-Q1** (Jan–Mar 2025). For each cohort month, average per-user completed revenue from orders placed from the signup-month start through the end of relative month 2 (signup month = relative month 0, so include three calendar months).

Completed revenue for an order = sum of `quantity * unit_price` on `order_items` for orders with `status = 'completed'`. Users with no such revenue count as 0.

Return columns:

- `cohort_month` — `YYYY-MM`
- `cohort_size`
- `avg_cum_revenue_m2` — average cumulative revenue per cohort user, rounded to 2 decimals

Row order does not matter.
