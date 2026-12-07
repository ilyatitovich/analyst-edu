# Data storytelling

State the finding, its uncertainty and the decision it supports. Distinguish an observed association from a causal claim.

**Example.** Conversion changed on the release date but no experiment was run. Which action best addresses this requirement?

Annotate the release and describe the observed association. Timing alone cannot rule out competing causes.

**Practice.** Build a bar chart titled **Acquisition mix**. From `users`, group by `country` as `country`; compute `count(*)` as `signups`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
