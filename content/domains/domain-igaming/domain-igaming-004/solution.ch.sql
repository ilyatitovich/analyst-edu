SELECT product,
       round(100.0 * sum(stake_usd - winnings_usd) / nullIf(sum(stake_usd), 0), 2) AS hold_pct
FROM bets
GROUP BY product
ORDER BY product;
