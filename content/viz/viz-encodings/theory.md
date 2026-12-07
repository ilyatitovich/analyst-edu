# Encode quantities

Position and length generally communicate quantities more precisely than area. Reserve categorical hues for labels without natural order.

**Example.** A heatmap encodes a nonnegative rate from low to high. Which action best addresses this requirement?

Use a sequential light-to-dark scale. Ordered luminance provides a consistent visual ranking.

**Practice.** Build a bar chart titled **Products per category**. From `items`, group by `category` as `category`; compute `count(*)` as `products`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
