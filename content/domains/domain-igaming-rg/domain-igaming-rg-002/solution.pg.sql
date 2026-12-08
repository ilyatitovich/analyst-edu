SELECT COUNT(*)::bigint AS review_queue
FROM (
  SELECT d.player_id
  FROM deposits d
  JOIN players p ON p.player_id = d.player_id
  WHERE d.status = 'completed'
    AND NOT p.is_self_excluded
  GROUP BY d.player_id
  HAVING COUNT(*) >= 4
) s;
