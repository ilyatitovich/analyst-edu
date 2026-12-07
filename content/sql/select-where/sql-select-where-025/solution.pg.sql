SELECT round(sum(amount_usd), 2) AS gross_usd,
       round(sum(amount_usd) * 0.3, 2) AS store_fee_usd,
       round(sum(amount_usd) * 0.7, 2) AS net_usd
FROM purchases
WHERE NOT is_refunded;
