WITH account_mrr AS (
  SELECT s.account_id, SUM(s.mrr) AS total_mrr
  FROM subscriptions AS s
  JOIN accounts AS a ON a.account_id = s.account_id
  WHERE s.status = 'active'
    AND a.industry = 'fintech'
  GROUP BY s.account_id
)
SELECT
  account_id,
  total_mrr,
  RANK() OVER (ORDER BY total_mrr DESC) AS mrr_rank
FROM account_mrr;
