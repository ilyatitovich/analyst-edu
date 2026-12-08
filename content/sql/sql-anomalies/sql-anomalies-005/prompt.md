Winsorize `items.price` at the **5th and 95th** percentiles (clamp values below p05 up to p05 and above p95 down to p95).

Return one row:

- `p05` — 2 decimals
- `p95` — 2 decimals
- `avg_raw` — average of original prices, 2 decimals
- `avg_winsorized` — average after clamping, 2 decimals
