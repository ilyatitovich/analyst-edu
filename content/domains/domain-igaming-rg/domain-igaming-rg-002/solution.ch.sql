SELECT count() AS review_queue
FROM (
  SELECT d.player_id
  FROM deposits d
  INNER JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND p.is_self_excluded = 0
  GROUP BY d.player_id
  HAVING count() >= 4
);
