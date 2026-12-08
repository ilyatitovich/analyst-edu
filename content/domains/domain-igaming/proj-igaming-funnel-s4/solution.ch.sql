WITH registered AS (
  SELECT count() AS n FROM players WHERE is_self_excluded = 0
),
ftds AS (
  SELECT uniqExact(p.player_id) AS n
  FROM players p
  INNER JOIN deposits d ON d.player_id = p.player_id
  WHERE p.is_self_excluded = 0 AND d.is_first_deposit = 1 AND d.status = 'completed'
),
repeats AS (
  SELECT uniqExact(p.player_id) AS n
  FROM players p
  INNER JOIN deposits d1 ON d1.player_id = p.player_id AND d1.is_first_deposit = 1 AND d1.status = 'completed'
  INNER JOIN deposits d2 ON d2.player_id = p.player_id AND d2.status = 'completed' AND d2.is_first_deposit = 0
  WHERE p.is_self_excluded = 0
)
SELECT r.n AS registered_players,
       f.n AS ftd_players,
       x.n AS repeat_depositors,
       round(100.0 * f.n / nullIf(r.n, 0), 2) AS reg_to_ftd_pct,
       round(100.0 * x.n / nullIf(f.n, 0), 2) AS ftd_to_repeat_pct
FROM registered r, ftds f, repeats x;
