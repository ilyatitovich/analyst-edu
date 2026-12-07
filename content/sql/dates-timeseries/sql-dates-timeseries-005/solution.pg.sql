SELECT
  to_char(date_trunc('month', issued_at), 'YYYY-MM') AS invoice_month,
  sum(amount) AS paid_amount
FROM invoices
WHERE status = 'paid'
GROUP BY 1
ORDER BY 1;
