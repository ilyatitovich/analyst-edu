Split **all** items into 4 equal-sized buckets with `NTILE(4)` ordered by `price` ascending (ties broken by `item_id`), so tile 1 holds the cheapest items.

Return how many items fall into each tile: columns `price_tile` and `item_count`. Row order does not matter.
