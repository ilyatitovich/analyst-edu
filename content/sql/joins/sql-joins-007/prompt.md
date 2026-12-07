Count the `accounts` that have **no active subscription** (no `subscriptions` row with `status = 'active'`). Accounts with only churned subscriptions - or none at all - count.

Return a single number in a column named `n`.

Hint: put the `status = 'active'` condition on the subscriptions side before checking for non-matches.
