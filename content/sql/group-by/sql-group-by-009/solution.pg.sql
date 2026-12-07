SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY price)::numeric AS median_price
FROM items;
