SELECT account_id, invoice_id, status
FROM (
  SELECT
    i.account_id,
    i.invoice_id,
    i.status,
    row_number() OVER (
      PARTITION BY i.account_id
      ORDER BY i.issued_at DESC, i.invoice_id DESC
    ) AS rn
  FROM invoices i
  JOIN accounts a ON a.account_id = i.account_id
  WHERE a.industry = 'healthcare'
) latest
WHERE rn = 1;
