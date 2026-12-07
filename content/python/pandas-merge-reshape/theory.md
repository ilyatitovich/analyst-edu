# Merge and reshape

Check key uniqueness before joining. Joining a one-row-per-group lookup to many detail rows should not multiply the details.

**Practice.** Using `items`, join the median price by category back to each record and count records strictly above it.

Assign the answer to `result`. Load the named table(s) from `/data/<table>.csv`.
