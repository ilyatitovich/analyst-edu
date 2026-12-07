A subscription that is still running has no end date (`ended_at` IS NULL). Churned subscriptions should have one.

For each subscription `status`, return:

- `status`
- `subscriptions` — total subscriptions with that status
- `open_ended` — how many of them have a NULL `ended_at`

A healthy table has `open_ended = subscriptions` for `active` and `open_ended = 0` for `churned`. Row order does not matter.
