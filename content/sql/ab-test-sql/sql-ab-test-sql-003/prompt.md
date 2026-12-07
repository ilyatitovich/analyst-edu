A sample ratio mismatch (SRM) check compares observed assignment counts with what the design promised. `paywall_v3` was designed as a **50/50** split.

For each variant of `paywall_v3` return:

- `variant`
- `observed` — installs assigned to the variant
- `expected` — total assigned installs / 2
- `chi_sq_part` — `(observed - expected)^2 / expected`, rounded to 2 decimals

Sum `chi_sq_part` over both variants to get the chi-square statistic (above ~3.84 is suspicious with 1 degree of freedom). Row order does not matter.
