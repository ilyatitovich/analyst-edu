Consider only **completed** orders. An order's value (`order_total`) is the sum of `quantity * unit_price` over its `order_items` rows.

Return the completed orders whose `order_total` is strictly greater than **twice the average** completed `order_total`.

Return columns `order_id` and `order_total`. Row order does not matter.
