SELECT count(*) FILTER (WHERE status = 'paid')::numeric
       / NULLIF(count(*), 0) AS paid_invoice_rate
FROM invoices;
