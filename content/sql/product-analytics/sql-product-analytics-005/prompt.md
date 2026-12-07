**ARPU** (average revenue per user) here is:

total completed order revenue ÷ distinct users who have any session.

- Revenue = `sum(quantity * unit_price)` for order lines whose order has `status = 'completed'`
- Users = `count(DISTINCT user_id)` from `sessions`

Return a single column:

- `arpu`

Row order does not matter.
