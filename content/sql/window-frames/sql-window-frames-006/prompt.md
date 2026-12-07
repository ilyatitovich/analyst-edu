Consider **paid** invoices (`status = 'paid'`) of accounts with `account_id <= 25`. For each invoice, compute the running sum of `amount` over that account's paid invoices ordered by `issued_at` (ties by `invoice_id`), from the account's first invoice up to the current one.

Return columns `invoice_id`, `account_id`, `amount`, and `running_amount`. Row order does not matter.
