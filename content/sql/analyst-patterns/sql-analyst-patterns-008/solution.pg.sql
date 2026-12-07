SELECT install_id, session_id, level_reached
FROM (
  SELECT
    s.install_id,
    s.session_id,
    s.level_reached,
    row_number() OVER (
      PARTITION BY s.install_id
      ORDER BY s.level_reached DESC, s.started_at, s.session_id
    ) AS rn
  FROM sessions s
  JOIN installs i ON i.install_id = s.install_id
  WHERE i.campaign = 'influencer'
) peak
WHERE rn = 1;
