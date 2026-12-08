WITH ggr AS (
  SELECT COALESCE(SUM(stake_usd - winnings_usd), 0) AS ggr
  FROM bets
),
bonus AS (
  SELECT COALESCE(SUM(bonus_cost_usd), 0) AS bonus_cost
  FROM bonuses
)
SELECT ROUND((g.ggr - b.bonus_cost)::numeric, 2) AS ngr
FROM ggr g
CROSS JOIN bonus b;
