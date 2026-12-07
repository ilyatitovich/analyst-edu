SELECT
  COALESCE(i.category, '(all)') AS category,
  count(*)::bigint AS line_count
FROM order_items oi
JOIN items i ON i.item_id = oi.item_id
GROUP BY ROLLUP (i.category);
