WITH ordered AS (
  SELECT event_id, user_id, event_at,
         LAG(event_at) OVER (PARTITION BY user_id ORDER BY event_at, event_id) AS prev_at
  FROM events
  WHERE user_id BETWEEN 1 AND 20
),
flagged AS (
  SELECT *,
         CASE
           WHEN prev_at IS NULL THEN 1
           WHEN extract(epoch FROM (event_at - prev_at)) >= 1800 THEN 1
           ELSE 0
         END AS new_session
  FROM ordered
)
SELECT event_id, user_id, event_at,
       SUM(new_session) OVER (
         PARTITION BY user_id
         ORDER BY event_at, event_id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS session_id
FROM flagged
ORDER BY user_id, event_at, event_id;
