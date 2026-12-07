WITH account_mrr AS (
  SELECT account_id, SUM(mrr) AS total_mrr
  FROM subscriptions
  WHERE status = 'active'
  GROUP BY account_id
)
SELECT
  account_id,
  total_mrr,
  RANK() OVER (ORDER BY total_mrr DESC) AS mrr_rank
FROM account_mrr;
