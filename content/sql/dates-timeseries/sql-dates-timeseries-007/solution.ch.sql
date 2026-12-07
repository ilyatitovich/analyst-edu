WITH m AS (
  SELECT
    countIf(signup_at >= '2025-11-01' AND signup_at < '2025-12-01') AS nov_n,
    countIf(signup_at >= '2025-12-01' AND signup_at < '2026-01-01') AS dec_n
  FROM users
)
SELECT
  nov_n AS nov_signups,
  dec_n AS dec_signups,
  round(100.0 * (toInt64(dec_n) - toInt64(nov_n)) / nullIf(nov_n, 0), 2) AS pct_change
FROM m;
