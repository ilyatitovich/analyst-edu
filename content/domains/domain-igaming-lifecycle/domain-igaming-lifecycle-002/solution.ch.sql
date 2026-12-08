WITH bounds AS (
  SELECT toDate(max(deposited_at)) AS as_of FROM deposits WHERE status = 'completed'
),
rfm AS (
  SELECT d.player_id,
         dateDiff('day', toDate(max(d.deposited_at)), any(b.as_of)) AS recency_days,
         count() AS frequency,
         sum(d.amount_usd) AS monetary
  FROM deposits d
  CROSS JOIN bounds b
  WHERE d.status = 'completed'
  GROUP BY d.player_id
)
SELECT
  countIf(recency_days <= 30 AND frequency >= 3) AS hot,
  countIf(NOT (recency_days <= 30 AND frequency >= 3) AND recency_days <= 90) AS warm,
  countIf(NOT (recency_days <= 30 AND frequency >= 3) AND NOT (recency_days <= 90)) AS cold
FROM rfm;
