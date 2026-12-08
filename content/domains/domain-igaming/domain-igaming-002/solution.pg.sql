SELECT p.channel,
       COUNT(*) AS ftd_count
FROM deposits d
JOIN players p ON p.player_id = d.player_id
WHERE d.is_first_deposit
  AND d.status = 'completed'
GROUP BY 1
ORDER BY 1;
