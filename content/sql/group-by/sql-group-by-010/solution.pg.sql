SELECT percentile_cont(0.9) WITHIN GROUP (ORDER BY unit_price)::numeric AS p90_unit_price
FROM order_items;
