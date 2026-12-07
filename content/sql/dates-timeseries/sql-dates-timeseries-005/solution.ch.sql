SELECT
  formatDateTime(toStartOfMonth(issued_at), '%Y-%m') AS invoice_month,
  sum(amount) AS paid_amount
FROM invoices
WHERE status = 'paid'
GROUP BY invoice_month
ORDER BY invoice_month;
