# Choose a chart

Start with the comparison: categories, trends, composition or association.

**Example.** A buyer wants to compare totals across six unrelated categories. Which action best addresses this requirement?

Use bars with a common zero baseline. Aligned length makes category magnitudes directly comparable.

**Practice.** Build a bar chart titled **Category price**. From `items`, group by `category` as `category`; compute `avg(price)::float` as `mean_price`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
