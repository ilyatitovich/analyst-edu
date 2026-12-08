Using all rows in `items`, compute the **1.5×IQR** fences on `price`.

Return one row:

- `q1` — 25th percentile of price, 2 decimals
- `q3` — 75th percentile of price, 2 decimals
- `iqr` — `q3 - q1`, 2 decimals
- `low_fence` — `q1 - 1.5 * iqr`, 2 decimals
- `high_fence` — `q3 + 1.5 * iqr`, 2 decimals
- `outlier_count` — number of items with `price < low_fence` or `price > high_fence`
