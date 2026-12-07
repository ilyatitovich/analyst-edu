# Ordered windows

A rolling window measures neighboring observations, so sort by a stable key first. Set the minimum observations explicitly when partial windows are meaningful.

**Practice.** Using `items`, sort by item_id, discard missing price, and find the maximum five-row rolling mean (full windows only).

Assign the answer to `result`. Load the named table(s) from `/data/<table>.csv`.
