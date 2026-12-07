SELECT round(sum(quantity * unit_price), 2) AS revenue
FROM order_items;
