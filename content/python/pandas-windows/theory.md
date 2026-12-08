# Ordered windows

A rolling window measures neighboring observations, so **sort by a stable key** first. Row order is the window axis unless you set a DatetimeIndex (see time series).

## Rolling and changes

- `rolling(n).mean()` / `.std()` default to full windows only; set `min_periods` when partial windows are meaningful.
- `diff` is the signed change from the previous row; `cummax` tracks running highs.

Entity-aware lags (`groupby(entity).shift`) and calendar `resample` belong with time series wrangling, not bare positional windows.

**Practice.** Peak rolling means, largest decline, running highs, and explicit `min_periods`.
