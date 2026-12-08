# Dates and calendars

Parse strings to timestamps before extracting month, weekday, or period. Keep the **calendar year** inside monthly groups so January 2023 and January 2024 do not collapse together.

## Habits

- `pd.to_datetime` (optionally `utc=True`) once; reuse the column.
- `dt.dayofweek`, `dt.to_period("M")`, and normalized dates answer weekend share, peak month, and distinct calendar days.
- Elapsed coverage is `(max - min).days` on the parsed series—not a row count.

Time-ordered `shift` / `resample` / timezone policy live in **Time series wrangling** after you can parse calendars reliably.

**Practice.** Weekend share, peak year-month, span in days, and distinct calendar dates.
