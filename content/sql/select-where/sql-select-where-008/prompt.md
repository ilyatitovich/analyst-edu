In the mobile game dataset, count the `installs` where:

- `platform` is `'android'`, **and**
- `campaign` is `'organic'` **or** `campaign` is missing (NULL)

Return a single number in a column named `n`.

Careful: `campaign = NULL` never matches, and AND binds tighter than OR - use parentheses.
