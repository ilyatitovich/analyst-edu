WITH completed AS (
  SELECT order_id FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
)
SELECT
  a.item_id AS item_id_a,
  b.item_id AS item_id_b,
  count(*)::bigint AS order_count
FROM order_items a
JOIN order_items b
  ON a.order_id = b.order_id
 AND a.item_id < b.item_id
JOIN completed c ON c.order_id = a.order_id
GROUP BY a.item_id, b.item_id
HAVING count(*) >= 3;
