SELECT user_id, order_id
FROM (
  SELECT
    o.user_id AS user_id,
    o.order_id AS order_id,
    row_number() OVER (
      PARTITION BY o.user_id
      ORDER BY o.ordered_at, o.order_id
    ) AS rn
  FROM orders AS o
  INNER JOIN users AS u ON u.user_id = o.user_id
  WHERE u.country = 'AU'
    AND o.status = 'completed'
) AS firsts
WHERE rn = 1;
