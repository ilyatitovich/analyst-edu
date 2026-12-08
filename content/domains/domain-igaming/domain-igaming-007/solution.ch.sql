WITH player_stake AS (
  SELECT player_id, sum(stake_usd) AS stake
  FROM bets
  GROUP BY player_id
),
ranked AS (
  SELECT player_id, stake,
         row_number() OVER (ORDER BY stake DESC) AS rn,
         count() OVER () AS n_players
  FROM player_stake
),
vip AS (
  SELECT stake
  FROM ranked
  WHERE rn <= greatest(1, ceil(0.05 * n_players))
)
SELECT round(100.0 * sum(stake) / nullIf((SELECT sum(stake) FROM player_stake), 0), 2) AS vip_share_pct
FROM vip;
