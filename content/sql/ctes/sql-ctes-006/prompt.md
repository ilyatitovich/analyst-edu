Define a CTE of purchases that were **not refunded**. Aggregate it per install.

Return columns `install_id`, `purchase_count` (number of non-refunded purchases), and `revenue_usd` (sum of `amount_usd`). Installs without any non-refunded purchase are not returned. Row order does not matter.
