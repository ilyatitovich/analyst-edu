**Cohort LTV** for users who signed up in **H1 2025** (signup_at from 2025-01-01 up to but not including 2025-07-01):

average completed order revenue **per cohort user**.

- Include users with no completed orders as **0** revenue (do not drop them)
- Completed revenue = `sum(quantity * unit_price)` on orders with `status = 'completed'`

Return a single column:

- `ltv`

Row order does not matter.
