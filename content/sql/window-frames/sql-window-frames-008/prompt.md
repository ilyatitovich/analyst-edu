GMV (gross merchandise value) is the sum of `quantity * unit_price` over order lines of **completed** orders. Compute daily GMV per calendar date (date part of `ordered_at`), then the cumulative GMV in date order.

Return columns `order_date`, `daily_gmv`, and `cumulative_gmv`. Row order does not matter.
