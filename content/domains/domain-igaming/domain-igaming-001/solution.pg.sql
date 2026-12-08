SELECT DATE(placed_at) AS day,
       ROUND(SUM(stake_usd - winnings_usd)::numeric, 2) AS ggr
FROM bets
GROUP BY 1
ORDER BY 1;
