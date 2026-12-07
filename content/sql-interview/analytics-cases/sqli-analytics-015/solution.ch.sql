SELECT countIf(status = 'paid') / nullIf(count(), 0) AS paid_invoice_rate
FROM invoices;
