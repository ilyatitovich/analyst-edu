# Dashboard interviews

Identify the decision and the interpretation a viewer could reasonably take away. Recommend a specific change and explain what it fixes.

**Example.** Two teams disagree on what the active-user tile measures. Which action best addresses this requirement?

Publish the activity event, population and time-window contract. A stable metric definition makes the figure reproducible.

**Practice.** Operations needs an overview panel for its morning review. The manager wants to know which order statuses account for the most work. Count orders, not order lines: each order should appear exactly once.

Build a bar chart titled **Order health dashboard**. From `orders`, group by `status` as `status`; compute `count(*)` as `orders`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation. Sort the query by orders descending so the results grid also works as a ranked drill-down.
