Operations needs an overview panel for its morning review. The manager wants to know which order statuses account for the most work. Count orders, not order lines: each order should appear exactly once.

Build a bar chart titled **Order health dashboard**. From `orders`, group by `status` as `status`; compute `count(*)` as `orders`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation. Sort the query by orders descending so the results grid also works as a ranked drill-down.
