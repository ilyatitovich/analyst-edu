SELECT toDate(placed_at) AS day,
       round(sum(stake_usd - winnings_usd), 2) AS ggr
FROM bets
GROUP BY day
ORDER BY day;
