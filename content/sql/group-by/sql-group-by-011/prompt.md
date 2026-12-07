Count order line rows (`order_items`) per item **category**, and also return a grand total row.

Use `GROUP BY ROLLUP (category)` (or equivalent grouping sets). Label the total row's category as `(all)` with `COALESCE`.

Return columns:

- `category` — item category, or `(all)` for the total
- `line_count` — number of `order_items` rows

Join `order_items` to `items` to get `category`. Row order does not matter.
