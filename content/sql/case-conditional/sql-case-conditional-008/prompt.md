Group acquisition channels into `'paid'` (channels starting with `paid_`: `paid_search`, `paid_social`) and `'organic_like'` (everything else). For each group return:

- `buyers` - distinct users who placed at least one **completed** order
- `completed_orders` - number of completed orders from those users

Join `users` to `orders`. Return columns `channel_group`, `buyers`, and `completed_orders`. Row order does not matter.
