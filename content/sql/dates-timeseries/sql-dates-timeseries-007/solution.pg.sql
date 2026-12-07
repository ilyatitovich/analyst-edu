WITH m AS (
  SELECT
    count(*) FILTER (
      WHERE signup_at >= '2025-11-01' AND signup_at < '2025-12-01'
    ) AS nov_n,
    count(*) FILTER (
      WHERE signup_at >= '2025-12-01' AND signup_at < '2026-01-01'
    ) AS dec_n
  FROM users
)
SELECT
  nov_n AS nov_signups,
  dec_n AS dec_signups,
  round(100.0 * (dec_n - nov_n) / nullif(nov_n, 0), 2) AS pct_change
FROM m;
