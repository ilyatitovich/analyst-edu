SELECT sum(oi.quantity * oi.unit_price)
       / nullIf(uniqExact(o.order_id), 0) AS aov
FROM orders o
INNER JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'completed';
