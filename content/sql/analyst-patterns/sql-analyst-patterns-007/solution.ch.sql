SELECT account_id, invoice_id, status
FROM (
  SELECT
    i.account_id AS account_id,
    i.invoice_id AS invoice_id,
    i.status AS status,
    row_number() OVER (
      PARTITION BY i.account_id
      ORDER BY i.issued_at DESC, i.invoice_id DESC
    ) AS rn
  FROM invoices AS i
  INNER JOIN accounts AS a ON a.account_id = i.account_id
  WHERE a.industry = 'healthcare'
) AS latest
WHERE rn = 1;
