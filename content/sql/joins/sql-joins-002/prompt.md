Compute each user's GMV from **completed** orders only, where GMV = sum of `quantity * unit_price` over their order lines. Return the 5 users with the highest GMV.

Return columns `user_id` and `gmv`. Order by `gmv` descending, breaking ties by `user_id` ascending. Row order **matters**.
