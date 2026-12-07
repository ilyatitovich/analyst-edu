For every account in the `healthcare` industry, find the **latest invoice** (greatest `issued_at`; if tied, the larger `invoice_id`).

Return columns:

- `account_id`
- `invoice_id`
- `status` — status of that latest invoice

Accounts with no invoices are not returned. Row order does not matter.
