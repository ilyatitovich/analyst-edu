# Dates and time series

Almost every analytics question has a time axis: orders per day, signups per month, sessions per week. The skill is turning raw timestamps into **buckets**, filtering **ranges** correctly, and comparing periods without off-by-one mistakes.

All timestamps in the sandbox datasets are stored in **UTC**.

## date-trunc

Truncating snaps a timestamp to the start of a unit (day, week, month). Group by the truncated value to build a time series.

```sql
-- Postgres
SELECT date_trunc('month', signup_at) AS month, count(*) AS signups
FROM users
GROUP BY 1;
```

```sql
-- ClickHouse
SELECT toStartOfMonth(signup_at) AS month, count() AS signups
FROM users
GROUP BY month;
```

| Unit | Postgres | ClickHouse |
| --- | --- | --- |
| day | `date_trunc('day', ts)` | `toStartOfDay(ts)` or `toDate(ts)` |
| week (Monday) | `date_trunc('week', ts)` | `toStartOfWeek(ts, 1)` |
| month | `date_trunc('month', ts)` | `toStartOfMonth(ts)` |

To compare results across engines (and in these katas) format the bucket as text: `to_char(x, 'YYYY-MM')` in Postgres and `formatDateTime(x, '%Y-%m')` in ClickHouse.

## date-ranges

Filter time with **half-open ranges**: `start <= ts AND ts < next_start`.

```sql
WHERE ordered_at >= '2025-10-01'
  AND ordered_at <  '2026-01-01'   -- Q4 2025
```

Why not `BETWEEN '2025-10-01' AND '2025-12-31'`? Because `'2025-12-31'` means midnight at the *start* of 31 December, so every order later that day is silently dropped. A half-open range never double counts a boundary and works for any timestamp precision.

## extract-parts

Pull a component out of a timestamp when you want to compare "all Mondays" or "all 14:00 hours" regardless of the date.

| Part | Postgres | ClickHouse |
| --- | --- | --- |
| hour (0-23) | `extract(hour FROM ts)` | `toHour(ts)` |
| ISO weekday (Mon=1..Sun=7) | `extract(isodow FROM ts)` | `toDayOfWeek(ts)` |
| month number | `extract(month FROM ts)` | `toMonth(ts)` |

Careful: Postgres `extract(dow ...)` numbers Sunday as 0; prefer `isodow`.

## day-of-week

"Average per weekday" is a **two-step** aggregation: first count per calendar day, then average those daily counts per weekday. Averaging in one step would mix up counts and days.

```sql
WITH daily AS (
  SELECT date_trunc('day', started_at)::date AS d, count(*) AS n
  FROM sessions GROUP BY 1
)
SELECT extract(isodow FROM d) AS weekday, avg(n)
FROM daily GROUP BY 1;
```

## week-buckets

Weeks are a convention. Postgres `date_trunc('week', ...)` and ClickHouse `toStartOfWeek(ts, 1)` both start on **Monday**; ClickHouse's default (mode 0) starts on Sunday, so always pass the mode.

## period-comparison

For month-over-month questions compute both periods in one pass with conditional aggregation, then derive the change:

```sql
-- Postgres
count(*) FILTER (WHERE signup_at >= '2025-11-01' AND signup_at < '2025-12-01') AS nov_n
-- ClickHouse
countIf(signup_at >= '2025-11-01' AND signup_at < '2025-12-01') AS nov_n
```

Percent change is `100 * (current - previous) / previous`. Guard the denominator with `NULLIF(previous, 0)`.

**ClickHouse gotcha:** `count()` returns an *unsigned* integer. `dec_n - nov_n` wraps around to a giant number when the result would be negative — cast with `toInt64(...)` first.

## date-spine

A `GROUP BY day` series **skips** days with no events. Charts and period averages usually need those days as zeros.

1. Build every calendar day in the range (`generate_series` in Postgres; `toDate(start) + arrayJoin(range(n))` in ClickHouse).
2. Aggregate the fact table by day.
3. `LEFT JOIN` the counts onto the calendar and `COALESCE(..., 0)`.

Finding gap days is the same calendar with `NOT IN` / anti-join instead of coalescing to zero.

## index-to-base

An **index** rescales a series so one period equals 100. That makes percent change from the base readable across series with different units.

```text
index = 100 * value / value_at_base_period
```

Pick the base deliberately (launch month, pre-change month) and keep it fixed when you redraw the chart.

## percent-of-total

Share of a period inside a larger whole (month of year, category of day):

```sql
100.0 * month_orders / sum(month_orders) OVER ()
```

Use a window or a scalar year total. Shares must add to ~100 for a complete partition.

## yoy-mom

**Month-over-month (MoM)** compares each month to the immediately previous month (`month_start - interval '1 month'` / `addMonths(..., -1)`). Use it for short-term momentum; seasonality often dominates MoM in retail and travel.

**Year-over-year (YoY)** compares the same calendar bucket across years. Prefer a monthly series joined to itself with a 12-month offset (`LAG(..., 12)` on a dense month spine, or `month_start - interval '1 year'`).

Hard-coding two date filters works for one ad-hoc slide; a spine scales when you need every month.

Same-month-last-year **ratio** is `current / prior_year` (guard with `NULLIF`).

Percent change for both MoM and YoY is `100 * (current - prior) / prior` with `NULLIF(prior, 0)`.

## ytd

**Year-to-date (YTD)** is a running sum from the year start through an as-of month (or day):

```sql
sum(orders) OVER (
  PARTITION BY year
  ORDER BY month_start
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
)
```

A fair **YTD vs prior year** readout aligns the as-of day: Jan–Mar 2025 versus Jan–Mar 2024 — never current YTD versus the full prior calendar year while the year is still open.

## calendar-rolling

A rolling sum on raw daily aggregates **skips missing days**, so a “7-row” window can span more than seven calendar days. Fill a date spine with zeros first, then:

```sql
sum(orders) OVER (
  ORDER BY day
  ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
)
```

## multi-period

Compare a month to the average of several earlier months with a frame that ends **before** the current row:

```sql
avg(orders) OVER (
  ORDER BY month
  ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING
)
```

## Time zones

Sandbox timestamps are **UTC**. If a product “day” is defined in a local zone, convert once (`AT TIME ZONE` / `toTimeZone`) before truncating — never mix zones inside one metric.

