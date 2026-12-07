SELECT user_id, order_id
FROM (
  SELECT
    o.user_id,
    o.order_id,
    row_number() OVER (
      PARTITION BY o.user_id
      ORDER BY o.ordered_at, o.order_id
    ) AS rn
  FROM orders o
  JOIN users u ON u.user_id = o.user_id
  WHERE u.country = 'AU'
    AND o.status = 'completed'
) firsts
WHERE rn = 1;
