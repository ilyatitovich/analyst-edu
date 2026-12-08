**Basket analysis**: among completed orders in **2025**, find unordered item pairs that appear together.

For each pair of distinct `item_id` values on the same completed order, count how many completed orders contain both items. Keep only pairs that appear in **at least 3** completed orders.

Return columns:

- `item_id_a` — smaller item_id
- `item_id_b` — larger item_id
- `order_count` — number of completed orders containing both

Always output `item_id_a < item_id_b`. Row order does not matter.
