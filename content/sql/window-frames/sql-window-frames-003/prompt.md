Count **completed** orders per calendar date (date part of `ordered_at`). Then add a running total of those daily counts in date order.

Return columns `order_date`, `daily_orders`, and `running_orders` (sum of `daily_orders` from the first date up to and including the current one). Row order does not matter.
