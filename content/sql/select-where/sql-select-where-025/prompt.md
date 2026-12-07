The app stores keep a 30% fee on every in-app purchase. Build a one-row revenue summary over purchases that were **not** refunded (`is_refunded` is false / 0):

- `gross_usd`: total `amount_usd`
- `store_fee_usd`: 30% of the gross
- `net_usd`: what the studio keeps, 70% of the gross

Round each value to 2 decimal places.
