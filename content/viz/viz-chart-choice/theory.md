# Choose a chart

Start with the comparison you need: categories, trends, composition, association, or a single sticky number. Prefer aligned length (bars), paired endpoints (slopegraphs), and bridges (waterfalls) when magnitudes matter. Avoid pies with many slices, 3D effects, and dual axes for magnitude comparisons.

**Simple text.** When leadership must remember one rate or total, lead with that number in large type instead of a decorative chart.

**Horizontal bars.** Long category names stay readable left-to-right; sort by magnitude unless the categories have a natural order.

**Slopegraph / paired change.** Before-versus-after across many items is clearer as paired endpoints than as a crowded grouped-bar forest.

**Waterfall.** Opening value plus adds and cuts makes the arithmetic of a bridge (headcount, revenue) visible.

**Practice.** Build a bar chart titled **Category price**. From `items`, group by `category` as `category`; compute `avg(price)::float` as `mean_price`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
