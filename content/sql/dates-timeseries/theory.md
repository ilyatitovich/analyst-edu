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

