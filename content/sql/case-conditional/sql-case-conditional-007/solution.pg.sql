SELECT
  sum(amount_usd) AS gross_usd,
  sum(CASE WHEN is_refunded THEN amount_usd ELSE 0 END) AS refunded_usd,
  sum(CASE WHEN NOT is_refunded THEN amount_usd ELSE 0 END) AS net_usd
FROM purchases;
