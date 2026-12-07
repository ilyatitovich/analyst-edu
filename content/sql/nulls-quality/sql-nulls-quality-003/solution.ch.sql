SELECT
  device,
  round(100.0 * countIf(landing_page IS NULL) / count(), 2) AS null_rate_pct
FROM sessions
GROUP BY device
ORDER BY device;
