SELECT product,
       ROUND(100.0 * SUM(stake_usd - winnings_usd) / NULLIF(SUM(stake_usd), 0), 2) AS hold_pct
FROM bets
GROUP BY product
ORDER BY product;
