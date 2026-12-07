SELECT round(sum(amount_usd), 2) AS total_usd
FROM purchases
WHERE NOT is_refunded;
