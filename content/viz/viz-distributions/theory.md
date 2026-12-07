# Distributions

A central estimate alone hides skew, multiple modes and tail risk. Choose comparable bins and sample units.

**Example.** Median response time looks fine but the slowest requests drive complaints. Which action best addresses this requirement?

Show a high percentile and its time trend. High percentiles describe poor experiences that a median can hide.

**Practice.** Build a bar chart titled **Catalog price bands**. From `items`, group by `floor(price/20)*20` as `band_start`; compute `count(*)` as `products`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
