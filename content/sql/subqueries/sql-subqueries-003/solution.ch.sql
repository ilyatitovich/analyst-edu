SELECT
  oi.order_id AS order_id,
  sum(oi.quantity * oi.unit_price) AS order_total
FROM order_items AS oi
INNER JOIN orders AS o ON o.order_id = oi.order_id
WHERE o.status = 'completed'
GROUP BY oi.order_id
HAVING toFloat64(sum(oi.quantity * oi.unit_price)) > 2 * (
  SELECT avg(t.total)
  FROM (
    SELECT sum(oi2.quantity * oi2.unit_price) AS total
    FROM order_items AS oi2
    INNER JOIN orders AS o2 ON o2.order_id = oi2.order_id
    WHERE o2.status = 'completed'
    GROUP BY oi2.order_id
  ) AS t
);
