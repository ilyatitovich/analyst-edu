WITH bounds AS (
  SELECT MAX(deposited_at)::date AS as_of FROM deposits WHERE status = 'completed'
),
rfm AS (
  SELECT d.player_id,
         (b.as_of - MAX(d.deposited_at)::date) AS recency_days,
         COUNT(*)::int AS frequency,
         SUM(d.amount_usd) AS monetary
  FROM deposits d
  CROSS JOIN bounds b
  WHERE d.status = 'completed'
  GROUP BY d.player_id, b.as_of
)
SELECT
  COUNT(*) FILTER (WHERE recency_days <= 30 AND frequency >= 3)::bigint AS hot,
  COUNT(*) FILTER (WHERE NOT (recency_days <= 30 AND frequency >= 3) AND recency_days <= 90)::bigint AS warm,
  COUNT(*) FILTER (WHERE NOT (recency_days <= 30 AND frequency >= 3) AND NOT (recency_days <= 90))::bigint AS cold
FROM rfm;
