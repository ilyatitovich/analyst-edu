For each item **category**, report the most expensive and least expensive **active** item names.

Use window functions (not `GROUP BY` + join):

- Order items inside each category by `price DESC`, then `item_id` ascending as a tie-break
- `most_expensive_name` = `FIRST_VALUE(name)` in that order
- `least_expensive_name` = `LAST_VALUE(name)` with an explicit frame covering the **whole** partition:
  `ROWS BETWEEN UNBOUNDED PRECEDING AND UNBOUNDED FOLLOWING`

(The default frame ends at the current row, so `LAST_VALUE` without that frame would be wrong.)

Return one row per category with columns:

- `category`
- `most_expensive_name`
- `least_expensive_name`

Only `is_active` items. Row order does not matter.
