SELECT round(
         (SELECT sum(stake_usd - winnings_usd) FROM bets)
         - (SELECT sum(bonus_cost_usd) FROM bonuses),
         2
       ) AS ngr;
