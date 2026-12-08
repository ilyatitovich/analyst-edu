WITH player_stake AS (
  SELECT player_id, SUM(stake_usd) AS stake
  FROM bets
  GROUP BY player_id
),
ranked AS (
  SELECT player_id, stake,
         ROW_NUMBER() OVER (ORDER BY stake DESC) AS rn,
         COUNT(*) OVER () AS n_players
  FROM player_stake
),
vip AS (
  SELECT stake
  FROM ranked
  WHERE rn <= GREATEST(1, CEIL(0.05 * n_players))
)
SELECT ROUND(100.0 * SUM(v.stake) / NULLIF((SELECT SUM(stake) FROM player_stake), 0), 2) AS vip_share_pct
FROM vip v;
