Count **all** orders per calendar date (date part of `ordered_at`; dates without orders do not appear). Then, for each date, show the order count of the **previous row** in date order. The first date has no previous row: use `0`.

Return columns `order_date`, `order_count`, and `prev_day_count`. Row order does not matter.
