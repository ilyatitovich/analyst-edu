From items, return item_id, price, and `pct_of_max` = price / NULLIF(MAX(price) OVER (), 0) as float. Order by item_id.
