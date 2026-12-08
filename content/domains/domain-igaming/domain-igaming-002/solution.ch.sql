SELECT p.channel AS channel,
       count() AS ftd_count
FROM deposits d
INNER JOIN players p ON p.player_id = d.player_id
WHERE d.is_first_deposit = 1
  AND d.status = 'completed'
GROUP BY channel
ORDER BY channel;
