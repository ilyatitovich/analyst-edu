# SQL cheat sheet

Dense reference for analyst interviews. Prefer clear filters and named CTEs over nested subqueries.

## SELECT and WHERE

```sql
SELECT col_a, col_b AS alias
FROM orders
WHERE status = 'paid'
  AND created_at >= DATE '2024-01-01'
ORDER BY created_at DESC
LIMIT 100;
```

| Clause | Role |
| --- | --- |
| `SELECT` | Project columns / expressions |
| `FROM` / `JOIN` | Build the row set |
| `WHERE` | Filter **rows** before aggregation |
| `GROUP BY` | Collapse rows into groups |
| `HAVING` | Filter **groups** after aggregation |
| `ORDER BY` | Sort final result |
| `LIMIT` / `OFFSET` | Truncate / page |

**Logical execution order (simplified):** `FROM` → `JOIN` → `WHERE` → `GROUP BY` → `HAVING` → `SELECT` → `ORDER BY` → `LIMIT`.

### Pitfalls

- Aliases from `SELECT` are **not** available in `WHERE` (use the expression again or a subquery/CTE).
- `WHERE` cannot use aggregate functions; put those in `HAVING` or a subquery.

## JOINs

```sql
SELECT o.id, u.email
FROM orders o
INNER JOIN users u ON u.id = o.user_id
LEFT JOIN payments p ON p.order_id = o.id;
```

| Join | Keeps |
| --- | --- |
| `INNER` | Matching rows only |
| `LEFT` | All left + matches (right null if none) |
| `RIGHT` | All right + matches |
| `FULL` | All from both (Postgres; limited elsewhere) |
| `CROSS` | Cartesian product |

### Pitfalls

- Join condition in `ON`; filters that should drop unmatched left rows belong in `WHERE` (turns `LEFT` into `INNER` if you filter right-side columns without allowing `NULL`).
- Always qualify columns when tables share names (`o.id` vs `u.id`).

## GROUP BY and HAVING

```sql
SELECT user_id, COUNT(*) AS orders, SUM(amount) AS revenue
FROM orders
WHERE status = 'paid'
GROUP BY user_id
HAVING SUM(amount) >= 100
ORDER BY revenue DESC;
```

Common aggregates: `COUNT(*)`, `COUNT(col)` (ignores nulls), `SUM`, `AVG`, `MIN`, `MAX`.

### Pitfalls

- Non-aggregated selected columns must appear in `GROUP BY` (strict SQL / Postgres).
- `COUNT(col)` ≠ `COUNT(*)` when `col` has nulls.

## CASE and conditionals

```sql
SELECT
  CASE
    WHEN amount >= 100 THEN 'high'
    WHEN amount >= 50 THEN 'mid'
    ELSE 'low'
  END AS bucket,
  COUNT(*) AS n
FROM orders
GROUP BY 1;
```

`COALESCE(a, b)` returns first non-null. `NULLIF(a, b)` returns null if equal (handy for divide-by-zero guards).

## NULLs

| Expression | Result when `x` is NULL |
| --- | --- |
| `x = 1` | UNKNOWN (row filtered out in `WHERE`) |
| `x IS NULL` | TRUE |
| `x IS NOT NULL` | FALSE |
| `COALESCE(x, 0)` | `0` |
| `COUNT(x)` | not counted |

`NOT IN (subquery)` fails if the subquery returns any `NULL`. Prefer `NOT EXISTS` or filter nulls.

## Strings

```sql
LOWER(email)
UPPER(country)
TRIM(name)
LEFT(sku, 3)          -- Postgres
SUBSTRING(sku FROM 1 FOR 3)
email LIKE '%@gmail.com'
email ~ '^[a-z]+@'    -- Postgres regex
CONCAT(first, ' ', last)
first || ' ' || last  -- Postgres
```

## Dates and time series

Sandbox timestamps are **UTC**. Bucket → filter with half-open ranges → compare periods. Prefer `timestamptz` + convert once before truncating.

### Current date and time (Postgres)

| Function | Type | Zone | Notes |
| --- | --- | --- | --- |
| `current_date` | `date` | session | Calendar date only |
| `current_time` | `timetz` | session | Time of day + offset |
| `current_timestamp` | `timestamptz` | session | Same idea as `now()` |
| `now()` | `timestamptz` | session | Transaction start time |
| `localtime` | `time` | session | Time of day, no zone |
| `localtimestamp` | `timestamp` | session | Timestamp **without** time zone |
| `timeofday()` | `text` | wall clock | Human-readable string; advances within a transaction |

```sql
SELECT current_date;
SELECT current_timestamp, now();          -- timestamptz (session TimeZone)
SELECT localtimestamp, localtime;         -- no zone on the value
SELECT timeofday();                       -- e.g. 'Wed Dec 09 08:42:00.123456 2026 CET'
```

`SHOW TimeZone;` — Docker Postgres is often **UTC**, so `current_date` can lag your local calendar near midnight.

| Elsewhere | Equivalent idea |
| --- | --- |
| SQL Server | `GETDATE()` → datetime (not Postgres) |
| ClickHouse | `today()`, `now()` |

### Truncate / bucket

| Unit | Postgres | ClickHouse |
| --- | --- | --- |
| day | `date_trunc('day', ts)` / `ts::date` | `toStartOfDay(ts)` / `toDate(ts)` |
| week (Mon) | `date_trunc('week', ts)` | `toStartOfWeek(ts, 1)` — mode `0` is Sunday |
| month | `date_trunc('month', ts)` | `toStartOfMonth(ts)` |
| label | `to_char(x, 'YYYY-MM')` | `formatDateTime(x, '%Y-%m')` |

```sql
SELECT date_trunc('month', ordered_at) AS month, count(*) AS orders
FROM orders
GROUP BY 1;
```

### Half-open ranges (always)

```sql
WHERE ordered_at >= '2025-10-01'
  AND ordered_at <  '2026-01-01'   -- Q4 2025, all of 31 Dec included
```

Avoid `BETWEEN '2025-10-01' AND '2025-12-31'` on timestamps: the upper bound is midnight at the **start** of 31 Dec, so that day’s events are dropped.

### Extract parts

| Part | Postgres | ClickHouse |
| --- | --- | --- |
| hour | `extract(hour FROM ts)` | `toHour(ts)` |
| day of month | `extract(day FROM ts)` / `date_part('day', ts)` | `toDayOfMonth(ts)` |
| weekday | `extract(isodow FROM ts)` — Mon=1 | `toDayOfWeek(ts)` |
| month # | `extract(month FROM ts)` | `toMonth(ts)` |

```sql
-- Postgres: date_part returns double precision; extract is the SQL-standard twin
SELECT date_part('day', current_timestamp);   -- day of month, e.g. 9
SELECT extract(day FROM current_timestamp);     -- same field via extract
```

Prefer `isodow` over `dow` (Postgres `dow` makes Sunday = 0).  
`date_part(field, ts)` ≡ `extract(field FROM ts)` for the usual calendar fields (`year`, `month`, `day`, `hour`, …).

Weekday averages are **two-step**: count per calendar day, then `avg` those daily counts by weekday — never average raw event rows in one pass.

### Date spine (fill zeros)

`GROUP BY day` skips empty days. Build a calendar, left-join facts, `coalesce(n, 0)`:

```sql
-- Postgres spine
SELECT d::date AS day
FROM generate_series(date '2025-10-01', date '2025-12-31', interval '1 day') d;

-- ClickHouse spine
SELECT toDate('2025-10-01') + number AS day
FROM numbers(dateDiff('day', toDate('2025-10-01'), toDate('2025-12-31')) + 1);
```

### MoM / YoY / YTD

Percent change: `100 * (current - prior) / nullif(prior, 0)`. In ClickHouse cast counts with `toInt64` before subtracting (unsigned wrap).

| Compare | Meaning | Join / window |
| --- | --- | --- |
| **MoM** | vs previous month | `prior.month = current.month - interval '1 month'` |
| **YoY** | vs same month last year | `prior.month = current.month - interval '1 year'` |
| **YTD** | sum from year start through as-of | running `sum(...) OVER (PARTITION BY year ORDER BY month …)` |

```sql
-- MoM / YoY: aggregate by month, self-join prior period
JOIN monthly prior ON prior.month_start = c.month_start - INTERVAL '1 month'  -- MoM
JOIN monthly prior ON prior.month_start = c.month_start - INTERVAL '1 year'   -- YoY

-- YTD within each year
sum(orders) OVER (
  PARTITION BY date_trunc('year', month_start)
  ORDER BY month_start
  ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
) AS ytd_orders
```

Fair YTD vs last year: same as-of day in both years (Jan–Mar 2025 vs Jan–Mar 2024), never open YTD vs full prior year.

### Rolling and multi-period

Spine first, then window — a 7-row frame on sparse days is not 7 calendar days.

```sql
sum(orders) OVER (ORDER BY day ROWS BETWEEN 6 PRECEDING AND CURRENT ROW)  -- 7-day
avg(orders) OVER (ORDER BY month ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING) -- vs prior 3
```

### Timezone pitfalls

- `current_date` / `now()` use session `TimeZone` (often **UTC** in Docker) — may differ from your local calendar day.
- Convert once (`AT TIME ZONE 'Europe/Berlin'` / `toTimeZone`) **before** `date_trunc`; never mix zones inside one metric.
- Partial current periods bias MoM/YoY/YTD — label incomplete months.

## Subqueries

```sql
-- Scalar
SELECT * FROM users
WHERE id = (SELECT user_id FROM orders ORDER BY amount DESC LIMIT 1);

-- Semi-join
SELECT * FROM users u
WHERE EXISTS (
  SELECT 1 FROM orders o WHERE o.user_id = u.id AND o.status = 'paid'
);

-- Derived table
SELECT user_id, revenue
FROM (
  SELECT user_id, SUM(amount) AS revenue
  FROM orders
  GROUP BY user_id
) t
WHERE revenue > 100;
```

Prefer `EXISTS` over `IN` for correlated “any match” checks.

## CTEs

```sql
WITH paid AS (
  SELECT user_id, amount
  FROM orders
  WHERE status = 'paid'
),
by_user AS (
  SELECT user_id, SUM(amount) AS revenue
  FROM paid
  GROUP BY user_id
)
SELECT * FROM by_user WHERE revenue >= 100;
```

CTEs improve readability; in Postgres they are optimization fences unless `MATERIALIZED` / `NOT MATERIALIZED` is specified (version-dependent). Chain CTEs for multi-step analyst logic.

## Window functions — ranking

```sql
SELECT
  user_id,
  amount,
  ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY created_at DESC) AS rn,
  RANK() OVER (ORDER BY amount DESC) AS rnk,
  DENSE_RANK() OVER (ORDER BY amount DESC) AS dense_rnk,
  NTILE(4) OVER (ORDER BY amount) AS quartile
FROM orders;
```

| Function | Ties |
| --- | --- |
| `ROW_NUMBER()` | Unique sequence, arbitrary among ties |
| `RANK()` | Same rank, gaps after ties |
| `DENSE_RANK()` | Same rank, no gaps |

Top-N per group: `ROW_NUMBER() ...` then filter `rn = 1` in an outer query/CTE.

## Window functions — aggregates and frames

```sql
SUM(amount) OVER (PARTITION BY user_id ORDER BY created_at) AS running_total,
AVG(amount) OVER (
  PARTITION BY user_id
  ORDER BY created_at
  ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
) AS rolling_7,
LAG(amount, 1) OVER (PARTITION BY user_id ORDER BY created_at) AS prev_amount,
LEAD(amount, 1) OVER (PARTITION BY user_id ORDER BY created_at) AS next_amount
```

Default frame for ordered windows is often `RANGE UNBOUNDED PRECEDING` (engine-specific). Prefer explicit `ROWS` for rolling windows.

## Set operations

```sql
SELECT user_id FROM paid_users
UNION          -- distinct
SELECT user_id FROM trial_users;

SELECT user_id FROM paid_users
UNION ALL      -- keep duplicates
SELECT user_id FROM trial_users;

SELECT user_id FROM cohort_a
INTERSECT
SELECT user_id FROM cohort_b;

SELECT user_id FROM cohort_a
EXCEPT         -- Postgres; MINUS in some engines
SELECT user_id FROM cohort_b;
```

Column counts and types must align. `ORDER BY` applies to the final combined result.

## Quality and analyst patterns

```sql
-- Deduplicate keeping latest
WITH ranked AS (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY entity_id ORDER BY updated_at DESC
  ) AS rn
  FROM events_raw
)
SELECT * FROM ranked WHERE rn = 1;

-- Safe division
SELECT SUM(revenue) / NULLIF(SUM(sessions), 0) AS rps;

-- Conditional aggregate
SELECT
  COUNT(*) FILTER (WHERE status = 'paid') AS paid_orders,  -- Postgres
  countIf(status = 'paid') AS paid_orders                  -- ClickHouse
FROM orders;
```

## Analysis patterns (cohorts, experiments, anomalies)

Timeline MoM / YoY / YTD, spines, and rolling windows: see **Dates and time series** above.

```sql
-- Index to a base period (rescale so base = 100)
100.0 * month_orders / nullif(jan_orders, 0) AS index_value

-- Cohort variants
-- retention: active on exact day N
-- survivorship: active on or after day N
-- returnship: second event within a window
-- cumulative: sum value from cohort start through period N

-- Basket pairs (unordered, count orders)
JOIN order_items b ON a.order_id = b.order_id AND a.item_id < b.item_id

-- Time-boxed experiment metric
purchased_at >= assigned_at AND purchased_at < assigned_at + INTERVAL '7 days'

-- IQR fence (Postgres)
percentile_cont(0.25) WITHIN GROUP (ORDER BY x)  -- Q1
-- ClickHouse: quantileExact(0.25)(x)
-- z = (x - avg(x)) / nullif(stddev_samp(x), 0)
-- winsorize: least(greatest(x, p05), p95)
```

## Postgres vs ClickHouse (quick)

| Topic | Postgres | ClickHouse |
| --- | --- | --- |
| Strings | `\|\|`, `LIKE`, `~` | `concat`, `like`, `match` |
| Dates | `DATE_TRUNC`, `INTERVAL '1 day'` | `toStartOfDay`, `INTERVAL 1 DAY` |
| Conditional count | `COUNT(*) FILTER (WHERE …)` | `countIf(…)` |
| `LIMIT BY` | — | `LIMIT n BY key` (top-n per key) |
| Full outer join | Yes | Limited / evolving |
| Final tables | — | ReplacingMergeTree + `FINAL` caveats |

When dialects diverge, write the logic in CTEs first, then adapt function names.

## DDL (schema)

```sql
CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE customers ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers (customer_id),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0)
);
```

| Kind | Examples |
| --- | --- |
| DDL | `CREATE` / `ALTER` / `DROP` table, view, index |
| DML | `INSERT` / `UPDATE` / `DELETE` |
| Constraints | `PRIMARY KEY`, `UNIQUE`, `FOREIGN KEY`, `CHECK`, `NOT NULL` |

## DML

```sql
INSERT INTO customers (customer_id, email) VALUES (1, 'a@x.com');
INSERT INTO customers (customer_id, email)
SELECT customer_id, email FROM staging;

UPDATE orders SET status = 'shipped' WHERE order_id = 2;
DELETE FROM orders WHERE status = 'cancelled';
```

Always scope `UPDATE`/`DELETE` with `WHERE`. Prefer insert-select for bulk loads.

## Views

```sql
CREATE VIEW v_order_customer AS
SELECT o.order_id, c.email, o.amount
FROM orders o
JOIN customers c ON c.customer_id = o.customer_id;

CREATE OR REPLACE VIEW v_names AS SELECT upper(name) AS name FROM people;
DROP VIEW v_old;
```

Views encapsulate joins and column security. Complex views are usually read-only.

## Metadata (`information_schema`)

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = current_schema()
  AND table_name = 'orders'
ORDER BY ordinal_position;

SELECT constraint_name, constraint_type
FROM information_schema.table_constraints
WHERE table_schema = current_schema()
  AND table_name = 'orders';
```

Filter by schema. Prefer standard `information_schema` in portable drills; engine catalogs (`pg_catalog`) are richer but vendor-specific.

## Indexes

```sql
CREATE INDEX orders_customer_created_idx ON orders (customer_id, created_at);
CREATE UNIQUE INDEX products_sku_uidx ON products (sku);
CREATE INDEX tickets_open_idx ON tickets (id) WHERE status = 'open';  -- partial
```

Indexes speed selective lookups and some joins/`ORDER BY`; they slow writes. Prefer sargable predicates (`ts >= … AND ts < …`) over wrapping columns in functions.
