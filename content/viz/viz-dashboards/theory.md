# Dashboard design

Design the first screen around a concrete decision, its owner and the frequency at which action is possible.

**Example.** Yesterday’s import failed but a KPI still looks plausible. Which action best addresses this requirement?

Display the last successful observation time near the KPI. A visible freshness signal separates old values from a current steady state.

**Practice.** Build a bar chart titled **Order status panel**. From `orders`, group by `status` as `status`; compute `count(distinct user_id)` as `buyers`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
