SELECT
  sum(amount_usd) AS gross_usd,
  sum(CASE WHEN is_refunded = 1 THEN amount_usd ELSE 0 END) AS refunded_usd,
  sum(CASE WHEN is_refunded = 0 THEN amount_usd ELSE 0 END) AS net_usd
FROM purchases;
