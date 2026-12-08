Flag `items` whose `price` has absolute **z-score** greater than 3, using the sample standard deviation over all item prices.

Return:

- `item_id`
- `price`
- `z_score` — `(price - mean) / stddev`, rounded to 3 decimals

Only outlier rows. Row order does not matter.
