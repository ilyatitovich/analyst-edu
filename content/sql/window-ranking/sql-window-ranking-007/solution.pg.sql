WITH install_spend AS (
  SELECT install_id, SUM(amount_usd) AS total_spend_usd
  FROM purchases
  WHERE NOT is_refunded
  GROUP BY install_id
),
ranked AS (
  SELECT
    install_id,
    total_spend_usd,
    RANK() OVER (ORDER BY total_spend_usd DESC) AS spend_rank
  FROM install_spend
)
SELECT install_id, total_spend_usd, spend_rank
FROM ranked
WHERE spend_rank <= 10;
