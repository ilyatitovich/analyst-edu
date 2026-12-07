Using **chained CTEs**:

1. `order_totals`: total value (`SUM(quantity * unit_price)`) of each **completed** order, with its `user_id`;
2. `user_spend`: total spend per user (sum of that user's completed order totals);
3. `stats`: the average per-user spend and the grand total spend across all users in `user_spend`.

Return the users whose `total_spend` is strictly greater than the average per-user spend, with their share of the grand total as a percentage.

Return columns `user_id`, `total_spend`, and `spend_share_pct` (`100 * total_spend / grand_total`, not rounded). Row order does not matter.
