For each item `category`, compute revenue (sum of `quantity * unit_price` over order lines) in two ways:

- `total_revenue` - across all order lines
- `completed_revenue` - only lines whose order has `status = 'completed'`

Join `order_items`, `orders`, and `items`. Return columns `category`, `total_revenue`, and `completed_revenue`. Row order does not matter.
