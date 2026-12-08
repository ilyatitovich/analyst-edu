# Time series wrangling

Calendar extracts (`dayofweek`, period labels) are not enough for consecutive change or calendar aggregates. Sort by **entity and timestamp** before `shift` / `diff`, and use a DatetimeIndex for `resample`.

## Lag and change

- `groupby(entity)[value].shift()` is the previous observation for that entity; the first row per entity has no lag.
- Positive deltas are raises only where a previous value exists.

## Resample and smoothers

- `resample("D")` / `"W-MON"` aggregates onto a stable calendar; empty bins matter when you average daily rates.
- A rolling mean treats each window member equally; **EWM** (`ewm(span=...)`) weights recent points more—state which smoother you chose.

## Timezones

Parse with `utc=True` (or stay consistently naive). Do not mix timezone-aware and naive timestamps in the same comparison.

**Practice.** Entity salary steps, weekly login peaks, daily resample means, EWM vs rolling, and UTC calendar days.
