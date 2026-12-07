For each install, sum `amount_usd` over its purchases that were **not refunded**. Rank installs by that total, highest first, with `RANK()`, and keep those with `spend_rank <= 10`. (Installs tied for 10th place are all kept.)

Return columns `install_id`, `total_spend_usd`, and `spend_rank`. Row order does not matter.
