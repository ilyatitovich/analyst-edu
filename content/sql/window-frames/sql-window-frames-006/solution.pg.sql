SELECT
  invoice_id,
  account_id,
  amount,
  SUM(amount) OVER (
    PARTITION BY account_id
    ORDER BY issued_at, invoice_id
    ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
  ) AS running_amount
FROM invoices
WHERE status = 'paid'
  AND account_id <= 25;
