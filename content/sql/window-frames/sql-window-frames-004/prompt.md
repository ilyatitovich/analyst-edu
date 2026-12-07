Count **all** orders per calendar date (date part of `ordered_at`; dates with no orders do not appear). Then compute a moving average of the daily counts over the current row and the 6 rows before it (7 rows, ordered by date). For the first dates, use however many rows are available.

Return columns `order_date`, `daily_orders`, and `moving_avg_7d`. Row order does not matter.
