WITH registered AS (
  SELECT COUNT(*)::bigint AS n FROM players WHERE NOT is_self_excluded
),
ftds AS (
  SELECT COUNT(DISTINCT p.player_id)::bigint AS n
  FROM players p
  JOIN deposits d ON d.player_id = p.player_id
  WHERE NOT p.is_self_excluded AND d.is_first_deposit AND d.status = 'completed'
),
repeats AS (
  SELECT COUNT(DISTINCT p.player_id)::bigint AS n
  FROM players p
  JOIN deposits d1 ON d1.player_id = p.player_id AND d1.is_first_deposit AND d1.status = 'completed'
  JOIN deposits d2 ON d2.player_id = p.player_id AND d2.status = 'completed' AND NOT d2.is_first_deposit
  WHERE NOT p.is_self_excluded
)
SELECT r.n AS registered_players,
       f.n AS ftd_players,
       x.n AS repeat_depositors,
       ROUND(100.0 * f.n / NULLIF(r.n, 0), 2) AS reg_to_ftd_pct,
       ROUND(100.0 * x.n / NULLIF(f.n, 0), 2) AS ftd_to_repeat_pct
FROM registered r, ftds f, repeats x;
