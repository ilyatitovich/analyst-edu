# Time series

Define the time bucket and whether it is complete. Sort by date and keep missing observations distinct from measured zeros.

**Example.** It is the second day of the current month; monthly totals appear to collapse. Which action best addresses this requirement?

Compare matching elapsed-day windows or label the month incomplete. A partial exposure period produces less volume even at constant intensity.

**Practice.** Build a line chart titled **Order trend**. From `orders`, group by `ordered_at::date` as `day`; compute `count(*)` as `orders`, casting the measure to double precision. Place the grouped key on x and the numeric measure on y, without a second aggregation.
