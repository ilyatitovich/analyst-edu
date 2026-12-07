Use two chained CTEs:

1. completed orders with their calendar date (the date part of `ordered_at`);
2. the number of completed orders **per date** (only dates that have at least one completed order).

Then return the average of those daily counts as `avg_daily_orders` (one row, one column). No rounding is required.
