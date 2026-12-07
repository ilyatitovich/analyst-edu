Count the items in each `category` (all items, active or not) and rank the categories by that count, highest first, with `DENSE_RANK()`. Categories with equal counts share a rank and the next rank is **not** skipped.

Return columns `category`, `item_count`, and `category_rank`. Row order does not matter.
