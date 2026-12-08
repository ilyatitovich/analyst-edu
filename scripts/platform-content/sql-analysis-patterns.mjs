/**
 * Emit analysis-pattern katas/quizzes from the SQL for Data Analysis syllabus map.
 * Original prompts and solutions only — no book text.
 */
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeQuiz, writeText } from './fs-utils.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const sql = (...parts) => join(root, 'content', 'sql', ...parts);

const dialects = ['postgres', 'clickhouse'];
const resultCheck = (extra = {}) => ({
  mode: 'resultset',
  order_sensitive: false,
  float_epsilon: 0.01,
  ...extra,
});

async function kata(skill, id, t) {
  const dir = sql(skill, id);
  const data = {
    id,
    skill,
    kind: 'kata',
    difficulty: t.difficulty ?? 3,
    dataset: t.dataset,
    dialects,
    title: t.title,
    prompt: t.prompt,
    hints: t.hints ?? [],
    check: resultCheck({
      float_epsilon: t.float_epsilon ?? 0.01,
      hidden_variants: t.hidden_variants,
      order_sensitive: t.order_sensitive ?? false,
    }),
  };
  // writeKata expects solution via code or we write files ourselves
  await writeText(join(dir, 'prompt.md'), t.prompt);
  await writeText(join(dir, 'solution.pg.sql'), t.pg);
  await writeText(join(dir, 'solution.ch.sql'), t.ch);
  const yaml = {
    id,
    skill,
    kind: 'kata',
    difficulty: t.difficulty ?? 3,
    dataset: t.dataset,
    dialects,
    title: t.title,
    prompt: './prompt.md',
    theory_refs: t.theory_refs ?? [],
    hints: t.hints ?? [],
    solution: { postgres: './solution.pg.sql', clickhouse: './solution.ch.sql' },
    check: {
      mode: 'resultset',
      order_sensitive: t.order_sensitive ?? false,
      float_epsilon: t.float_epsilon ?? 0.01,
      ...(t.hidden_variants ? { hidden_variants: t.hidden_variants } : {}),
    },
  };
  const { writeYaml } = await import('./fs-utils.mjs');
  await writeYaml(join(dir, `${id}.yaml`), yaml);
}

async function quiz(skill, id, t) {
  await writeQuiz(sql(skill, id), {
    id,
    skill,
    difficulty: t.difficulty ?? 2,
    title: t.title,
    prompt: t.prompt,
    answer: t.answer,
    wrong: t.wrong,
    explanation: t.explanation,
    competencies: ['sql'],
    tags: t.tags ?? [],
  });
}

/* -------------------- dates-timeseries -------------------- */
async function dates() {
  const skill = 'dates-timeseries';
  const hv = ['ecommerce_v2'];

  await kata(skill, 'sql-dates-timeseries-010', {
    title: 'Index monthly completed orders to January 2025',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['dates-timeseries/index-to-base'],
    hidden_variants: hv,
    hints: [
      'Aggregate completed orders by month for 2025',
      'Base = January 2025 count; index = 100 * month_count / base',
      'Format month as YYYY-MM text',
    ],
    prompt: `Build a **base-period index** for completed orders in **2025**.

For each calendar month in 2025, count orders with \`status = 'completed'\`. Treat **January 2025** as the base period with index **100**.

Return columns:

- \`month\` — month as text \`YYYY-MM\`
- \`orders\` — completed order count that month
- \`index_value\` — \`100 * orders / january_orders\`, rounded to 2 decimals

Every 2025 month with completed orders should appear. Row order does not matter.`,
    pg: `WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
base AS (
  SELECT orders AS jan_orders FROM monthly WHERE month_start = date '2025-01-01'
)
SELECT
  to_char(m.month_start, 'YYYY-MM') AS month,
  m.orders,
  round(100.0 * m.orders / b.jan_orders, 2) AS index_value
FROM monthly m
CROSS JOIN base b;`,
    ch: `WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
),
base AS (
  SELECT orders AS jan_orders FROM monthly WHERE month_start = toDate('2025-01-01')
)
SELECT
  formatDateTime(m.month_start, '%Y-%m') AS month,
  m.orders,
  round(100.0 * m.orders / b.jan_orders, 2) AS index_value
FROM monthly m
CROSS JOIN base b;`,
  });

  await kata(skill, 'sql-dates-timeseries-011', {
    title: 'Share of 2025 completed orders by month',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['dates-timeseries/percent-of-total'],
    hidden_variants: hv,
    hints: [
      'Count completed orders per month in 2025',
      'Divide each month by the year total (window SUM or scalar subquery)',
    ],
    prompt: `For **completed** orders in **2025**, report each month's share of the year's total.

Return columns:

- \`month\` — \`YYYY-MM\`
- \`orders\` — completed order count that month
- \`pct_of_year\` — \`100 * orders / year_total\`, rounded to 2 decimals

Row order does not matter.`,
    pg: `WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
)
SELECT
  to_char(month_start, 'YYYY-MM') AS month,
  orders,
  round(100.0 * orders / sum(orders) OVER (), 2) AS pct_of_year
FROM monthly;`,
    ch: `WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
)
SELECT
  formatDateTime(month_start, '%Y-%m') AS month,
  orders,
  round(100.0 * orders / sum(orders) OVER (), 2) AS pct_of_year
FROM monthly;`,
  });

  await kata(skill, 'sql-dates-timeseries-012', {
    title: 'Year-over-year completed orders on a month spine',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['dates-timeseries/yoy-mom'],
    hidden_variants: hv,
    float_epsilon: 0.02,
    hints: [
      'Aggregate completed orders by month for 2024 and 2025',
      'Use LAG(..., 12) on a continuous month series, or self-join month to month-12',
    ],
    prompt: `Compare **completed** order counts **year over year** for every calendar month in **2025**.

For each 2025 month, find the completed-order count in the **same calendar month of 2024**.

Return columns:

- \`month\` — 2025 month as \`YYYY-MM\`
- \`orders\` — completed orders in that 2025 month
- \`orders_prior_year\` — completed orders in the matching 2024 month
- \`yoy_pct\` — \`100 * (orders - orders_prior_year) / orders_prior_year\`, rounded to 2 decimals

Assume both years have every month present for completed orders. Row order does not matter.`,
    pg: `WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
)
SELECT
  to_char(c.month_start, 'YYYY-MM') AS month,
  c.orders,
  p.orders AS orders_prior_year,
  round(100.0 * (c.orders - p.orders) / nullif(p.orders, 0), 2) AS yoy_pct
FROM monthly c
JOIN monthly p ON p.month_start = (c.month_start - interval '1 year')::date
WHERE c.month_start >= date '2025-01-01'
  AND c.month_start < date '2026-01-01';`,
    ch: `WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
)
SELECT
  formatDateTime(c.month_start, '%Y-%m') AS month,
  c.orders,
  p.orders AS orders_prior_year,
  round(100.0 * (toInt64(c.orders) - toInt64(p.orders)) / nullIf(toFloat64(p.orders), 0), 2) AS yoy_pct
FROM monthly c
JOIN monthly p ON p.month_start = addMonths(c.month_start, -12)
WHERE c.month_start >= toDate('2025-01-01')
  AND c.month_start < toDate('2026-01-01');`,
  });

  await kata(skill, 'sql-dates-timeseries-013', {
    title: '7-day rolling completed orders after a date spine',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['dates-timeseries/calendar-rolling'],
    hidden_variants: hv,
    hints: [
      'Spine every day in Q4 2025, LEFT JOIN daily completed counts (0 when missing)',
      'Then SUM over ROWS BETWEEN 6 PRECEDING AND CURRENT ROW ordered by day',
    ],
    prompt: `For **Q4 2025** (2025-10-01 through 2025-12-31), build a **calendar-aware 7-day rolling sum** of completed orders.

Steps:

1. Include **every calendar day** in the range (days with no completed orders count as 0).
2. For each day, \`rolling_7\` is the sum of completed orders over that day and the previous 6 calendar days.

Return columns:

- \`day\` — \`YYYY-MM-DD\`
- \`orders\` — completed orders that day (0 if none)
- \`rolling_7\` — 7-day rolling sum (shorter near the start of the spine)

Row order does not matter.`,
    pg: `WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
),
daily AS (
  SELECT ordered_at::date AS d, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
filled AS (
  SELECT c.d, coalesce(daily.orders, 0)::bigint AS orders
  FROM calendar c
  LEFT JOIN daily ON daily.d = c.d
)
SELECT
  to_char(d, 'YYYY-MM-DD') AS day,
  orders,
  sum(orders) OVER (
    ORDER BY d
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  )::bigint AS rolling_7
FROM filled;`,
    ch: `WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
),
daily AS (
  SELECT toDate(ordered_at) AS d, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY d
),
filled AS (
  SELECT c.d, coalesce(daily.orders, 0) AS orders
  FROM calendar c
  LEFT JOIN daily ON daily.d = c.d
)
SELECT
  formatDateTime(d, '%Y-%m-%d') AS day,
  orders,
  sum(orders) OVER (
    ORDER BY d
    ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
  ) AS rolling_7
FROM filled;`,
  });

  await kata(skill, 'sql-dates-timeseries-014', {
    title: 'Same-month-last-year ratio for completed orders',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['dates-timeseries/yoy-mom'],
    hidden_variants: hv,
    float_epsilon: 0.02,
    hints: [
      'Compare each 2025 month to the same month in 2024',
      'ratio = current / prior_year',
    ],
    prompt: `For each calendar month in **2025**, compare completed-order volume to the **same month last year**.

Return columns:

- \`month\` — 2025 month \`YYYY-MM\`
- \`orders\` — completed orders that month
- \`same_month_ly\` — completed orders in the matching 2024 month
- \`ratio\` — \`orders / same_month_ly\`, rounded to 3 decimals

Row order does not matter.`,
    pg: `WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
)
SELECT
  to_char(c.month_start, 'YYYY-MM') AS month,
  c.orders,
  p.orders AS same_month_ly,
  round(c.orders::numeric / nullif(p.orders, 0), 3) AS ratio
FROM monthly c
JOIN monthly p ON p.month_start = (c.month_start - interval '1 year')::date
WHERE c.month_start >= date '2025-01-01'
  AND c.month_start < date '2026-01-01';`,
    ch: `WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-01-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
)
SELECT
  formatDateTime(c.month_start, '%Y-%m') AS month,
  c.orders,
  p.orders AS same_month_ly,
  round(toFloat64(c.orders) / nullIf(toFloat64(p.orders), 0), 3) AS ratio
FROM monthly c
JOIN monthly p ON p.month_start = addMonths(c.month_start, -12)
WHERE c.month_start >= toDate('2025-01-01')
  AND c.month_start < toDate('2026-01-01');`,
  });

  await kata(skill, 'sql-dates-timeseries-015', {
    title: 'Compare each month to the prior three-month average',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['dates-timeseries/multi-period'],
    hidden_variants: hv,
    float_epsilon: 0.02,
    hints: [
      'Monthly completed counts for 2024-10 through 2025-12 help seed early 2025 averages',
      'For each 2025 month, avg of the previous three months via LAG or a framed AVG',
    ],
    prompt: `For each calendar month in **2025**, compare completed-order count to the **average of the previous three months**.

Return columns:

- \`month\` — \`YYYY-MM\`
- \`orders\` — completed orders that month
- \`avg_prior_3\` — average of the three preceding months' completed counts, rounded to 2 decimals
- \`vs_avg_pct\` — \`100 * (orders - avg_prior_3) / avg_prior_3\`, rounded to 2 decimals

Use months before January 2025 when needed for the early-2025 averages. Row order does not matter.`,
    pg: `WITH monthly AS (
  SELECT date_trunc('month', ordered_at)::date AS month_start, count(*)::bigint AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
scored AS (
  SELECT
    month_start,
    orders,
    avg(orders) OVER (
      ORDER BY month_start
      ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING
    ) AS avg_prior_3
  FROM monthly
)
SELECT
  to_char(month_start, 'YYYY-MM') AS month,
  orders,
  round(avg_prior_3::numeric, 2) AS avg_prior_3,
  round(100.0 * (orders - avg_prior_3) / nullif(avg_prior_3, 0), 2) AS vs_avg_pct
FROM scored
WHERE month_start >= date '2025-01-01'
  AND month_start < date '2026-01-01';`,
    ch: `WITH monthly AS (
  SELECT toStartOfMonth(ordered_at) AS month_start, count() AS orders
  FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2024-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY month_start
),
scored AS (
  SELECT
    month_start,
    orders,
    avg(orders) OVER (
      ORDER BY month_start
      ROWS BETWEEN 3 PRECEDING AND 1 PRECEDING
    ) AS avg_prior_3
  FROM monthly
)
SELECT
  formatDateTime(month_start, '%Y-%m') AS month,
  orders,
  round(avg_prior_3, 2) AS avg_prior_3,
  round(100.0 * (toFloat64(orders) - avg_prior_3) / nullIf(avg_prior_3, 0), 2) AS vs_avg_pct
FROM scored
WHERE month_start >= toDate('2025-01-01')
  AND month_start < toDate('2026-01-01');`,
  });
}

/* -------------------- product-analytics -------------------- */
async function product() {
  const skill = 'product-analytics';

  await kata(skill, 'sql-product-analytics-008', {
    title: 'Month-1 survivorship for H1 2025 signup cohort',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['product-analytics/survivorship'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'Cohort = users with signup_at in H1 2025',
      'Survived month 1 = at least one session on or after signup_day + 30',
    ],
    prompt: `**Survivorship** asks whether someone is still around *through* a horizon, not only on an exact day.

Cohort: users whose \`signup_at\` is in **H1 2025** (2025-01-01 up to but not including 2025-07-01).

A user **survives to day 30** if they have at least one session on a UTC calendar day **on or after** \`signup_day + 30\`.

Return one row:

- \`cohort_size\`
- \`survived_d30\`
- \`survivorship_pct\` — \`100 * survived_d30 / cohort_size\`, rounded to 2 decimals`,
    pg: `WITH cohort AS (
  SELECT user_id, signup_at::date AS signup_day
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-07-01'
),
survived AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN sessions s ON s.user_id = c.user_id
    AND s.started_at::date >= c.signup_day + 30
)
SELECT
  (SELECT count(*) FROM cohort)::bigint AS cohort_size,
  (SELECT count(*) FROM survived)::bigint AS survived_d30,
  round(100.0 * (SELECT count(*) FROM survived) / (SELECT count(*) FROM cohort), 2) AS survivorship_pct;`,
    ch: `WITH cohort AS (
  SELECT user_id, toDate(signup_at) AS signup_day
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-07-01'
),
survived AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN sessions s ON s.user_id = c.user_id
    AND toDate(s.started_at) >= c.signup_day + 30
)
SELECT
  (SELECT count() FROM cohort) AS cohort_size,
  (SELECT count() FROM survived) AS survived_d30,
  round(100.0 * (SELECT count() FROM survived) / (SELECT count() FROM cohort), 2) AS survivorship_pct;`,
  });

  await kata(skill, 'sql-product-analytics-009', {
    title: 'Returnship: second completed order within 90 days',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['product-analytics/returnship'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'First completed order date per user who first ordered in H1 2025',
      'Returnship = at least one later completed order within 90 days of that first order day',
    ],
    prompt: `**Returnship** (repeat purchase) asks whether someone came back at least once after a defining event.

Define each user's **first completed order day** (\`status = 'completed'\`). Keep users whose first completed order day falls in **H1 2025**.

A user shows returnship if they have at least one **later** completed order whose UTC day is between 1 and 90 days after that first order day.

Return one row:

- \`cohort_size\`
- \`returned\`
- \`returnship_pct\` — \`100 * returned / cohort_size\`, rounded to 2 decimals`,
    pg: `WITH firsts AS (
  SELECT user_id, min(ordered_at::date) AS first_day
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
),
cohort AS (
  SELECT user_id, first_day
  FROM firsts
  WHERE first_day >= date '2025-01-01' AND first_day < date '2025-07-01'
),
returned AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN orders o ON o.user_id = c.user_id
    AND o.status = 'completed'
    AND o.ordered_at::date > c.first_day
    AND o.ordered_at::date <= c.first_day + 90
)
SELECT
  (SELECT count(*) FROM cohort)::bigint AS cohort_size,
  (SELECT count(*) FROM returned)::bigint AS returned,
  round(100.0 * (SELECT count(*) FROM returned) / (SELECT count(*) FROM cohort), 2) AS returnship_pct;`,
    ch: `WITH firsts AS (
  SELECT user_id, min(toDate(ordered_at)) AS first_day
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
),
cohort AS (
  SELECT user_id, first_day
  FROM firsts
  WHERE first_day >= toDate('2025-01-01') AND first_day < toDate('2025-07-01')
),
returned AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN orders o ON o.user_id = c.user_id
    AND o.status = 'completed'
    AND toDate(o.ordered_at) > c.first_day
    AND toDate(o.ordered_at) <= c.first_day + 90
)
SELECT
  (SELECT count() FROM cohort) AS cohort_size,
  (SELECT count() FROM returned) AS returned,
  round(100.0 * (SELECT count() FROM returned) / (SELECT count() FROM cohort), 2) AS returnship_pct;`,
  });

  await kata(skill, 'sql-product-analytics-010', {
    title: 'Cumulative completed revenue by signup month through month 2',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['product-analytics/cumulative-cohort'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.05,
    hints: [
      'Cohort = signup month; include users with zero revenue via LEFT JOIN',
      'Sum order_items revenue for completed orders within 0..2 months of signup month start',
    ],
    prompt: `**Cumulative cohort revenue** through relative month 2.

Cohort users by signup month for signups in **2025-Q1** (Jan–Mar 2025). For each cohort month, average per-user completed revenue from orders placed from the signup-month start through the end of relative month 2 (signup month = relative month 0, so include three calendar months).

Completed revenue for an order = sum of \`quantity * unit_price\` on \`order_items\` for orders with \`status = 'completed'\`. Users with no such revenue count as 0.

Return columns:

- \`cohort_month\` — \`YYYY-MM\`
- \`cohort_size\`
- \`avg_cum_revenue_m2\` — average cumulative revenue per cohort user, rounded to 2 decimals

Row order does not matter.`,
    pg: `WITH cohort AS (
  SELECT user_id, date_trunc('month', signup_at)::date AS cohort_month
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-04-01'
),
rev AS (
  SELECT
    c.user_id,
    c.cohort_month,
    coalesce(sum(oi.quantity * oi.unit_price), 0)::numeric AS revenue
  FROM cohort c
  LEFT JOIN orders o
    ON o.user_id = c.user_id
   AND o.status = 'completed'
   AND o.ordered_at >= c.cohort_month
   AND o.ordered_at < (c.cohort_month + interval '3 months')
  LEFT JOIN order_items oi ON oi.order_id = o.order_id
  GROUP BY c.user_id, c.cohort_month
)
SELECT
  to_char(cohort_month, 'YYYY-MM') AS cohort_month,
  count(*)::bigint AS cohort_size,
  round(avg(revenue), 2) AS avg_cum_revenue_m2
FROM rev
GROUP BY cohort_month;`,
    ch: `WITH cohort AS (
  SELECT user_id, toStartOfMonth(signup_at) AS cohort_month
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-04-01'
),
rev AS (
  SELECT
    c.user_id,
    c.cohort_month,
    coalesce(sum(oi.quantity * oi.unit_price), 0) AS revenue
  FROM cohort c
  LEFT JOIN orders o
    ON o.user_id = c.user_id
   AND o.status = 'completed'
   AND o.ordered_at >= c.cohort_month
   AND o.ordered_at < addMonths(c.cohort_month, 3)
  LEFT JOIN order_items oi ON oi.order_id = o.order_id
  GROUP BY c.user_id, c.cohort_month
)
SELECT
  formatDateTime(cohort_month, '%Y-%m') AS cohort_month,
  count() AS cohort_size,
  round(avg(revenue), 2) AS avg_cum_revenue_m2
FROM rev
GROUP BY cohort_month;`,
  });

  await kata(skill, 'sql-product-analytics-011', {
    title: 'Sparse day-N retention grid with zeros',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['product-analytics/sparse-cohort-grid'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'Cross join signup months with periods 0..3 so empty cells stay',
      'period 0 = signup day; period n = signup_day + 7*n',
    ],
    prompt: `Build a **sparse retention grid** for users who signed up in **January or February 2025**.

Cohort key: signup month (\`YYYY-MM\`). Periods: \`0, 1, 2, 3\` where period \`n\` means activity on the UTC day exactly \`7 * n\` days after the signup day (period 0 = signup day).

For every (cohort_month, period) pair — including pairs with **zero** retained users — return:

- \`cohort_month\`
- \`period\`
- \`cohort_size\`
- \`retained\`
- \`retention_pct\` — \`100 * retained / cohort_size\`, rounded to 2 decimals (0 when cohort_size > 0 and retained = 0)

Row order does not matter.`,
    pg: `WITH cohort AS (
  SELECT user_id, date_trunc('month', signup_at)::date AS cohort_month, signup_at::date AS signup_day
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-03-01'
),
sizes AS (
  SELECT cohort_month, count(*)::bigint AS cohort_size FROM cohort GROUP BY 1
),
periods AS (
  SELECT generate_series(0, 3) AS period
),
grid AS (
  SELECT s.cohort_month, s.cohort_size, p.period
  FROM sizes s CROSS JOIN periods p
),
session_days AS (
  SELECT DISTINCT user_id, started_at::date AS day FROM sessions
),
retained AS (
  SELECT c.cohort_month, p.period, count(DISTINCT c.user_id)::bigint AS retained
  FROM cohort c
  CROSS JOIN periods p
  JOIN session_days sd
    ON sd.user_id = c.user_id
   AND sd.day = c.signup_day + (7 * p.period)
  GROUP BY c.cohort_month, p.period
)
SELECT
  to_char(g.cohort_month, 'YYYY-MM') AS cohort_month,
  g.period,
  g.cohort_size,
  coalesce(r.retained, 0)::bigint AS retained,
  round(100.0 * coalesce(r.retained, 0) / g.cohort_size, 2) AS retention_pct
FROM grid g
LEFT JOIN retained r
  ON r.cohort_month = g.cohort_month AND r.period = g.period;`,
    ch: `WITH cohort AS (
  SELECT user_id, toStartOfMonth(signup_at) AS cohort_month, toDate(signup_at) AS signup_day
  FROM users
  WHERE signup_at >= '2025-01-01' AND signup_at < '2025-03-01'
),
sizes AS (
  SELECT cohort_month, count() AS cohort_size FROM cohort GROUP BY cohort_month
),
periods AS (
  SELECT arrayJoin(range(4)) AS period
),
grid AS (
  SELECT s.cohort_month, s.cohort_size, p.period
  FROM sizes s CROSS JOIN periods p
),
session_days AS (
  SELECT DISTINCT user_id, toDate(started_at) AS day FROM sessions
),
retained AS (
  SELECT c.cohort_month, p.period, uniqExact(c.user_id) AS retained
  FROM cohort c
  CROSS JOIN periods p
  JOIN session_days sd
    ON sd.user_id = c.user_id
   AND sd.day = c.signup_day + (7 * p.period)
  GROUP BY c.cohort_month, p.period
)
SELECT
  formatDateTime(g.cohort_month, '%Y-%m') AS cohort_month,
  g.period,
  g.cohort_size,
  coalesce(r.retained, 0) AS retained,
  round(100.0 * coalesce(r.retained, 0) / g.cohort_size, 2) AS retention_pct
FROM grid g
LEFT JOIN retained r
  ON r.cohort_month = g.cohort_month AND r.period = g.period;`,
  });

  await kata(skill, 'sql-product-analytics-012', {
    title: 'First-purchase cohort day-30 retention',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['product-analytics/first-purchase-cohort'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'Cohort day = first completed order day, not signup_at',
      'Retained = session exactly 30 days later',
    ],
    prompt: `Define cohorts by **first completed purchase**, not signup.

Users whose first \`status = 'completed'\` order day is in **Q1 2025**. A user is retained on day 30 if they have a session on the UTC day exactly 30 days after that first purchase day.

Return one row:

- \`cohort_size\`
- \`retained_d30\`
- \`retention_pct\` — rounded to 2 decimals`,
    pg: `WITH firsts AS (
  SELECT user_id, min(ordered_at::date) AS first_day
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
),
cohort AS (
  SELECT user_id, first_day
  FROM firsts
  WHERE first_day >= date '2025-01-01' AND first_day < date '2025-04-01'
),
session_days AS (
  SELECT DISTINCT user_id, started_at::date AS day FROM sessions
),
retained AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN session_days sd ON sd.user_id = c.user_id AND sd.day = c.first_day + 30
)
SELECT
  (SELECT count(*) FROM cohort)::bigint AS cohort_size,
  (SELECT count(*) FROM retained)::bigint AS retained_d30,
  round(100.0 * (SELECT count(*) FROM retained) / (SELECT count(*) FROM cohort), 2) AS retention_pct;`,
    ch: `WITH firsts AS (
  SELECT user_id, min(toDate(ordered_at)) AS first_day
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
),
cohort AS (
  SELECT user_id, first_day
  FROM firsts
  WHERE first_day >= toDate('2025-01-01') AND first_day < toDate('2025-04-01')
),
session_days AS (
  SELECT DISTINCT user_id, toDate(started_at) AS day FROM sessions
),
retained AS (
  SELECT DISTINCT c.user_id
  FROM cohort c
  JOIN session_days sd ON sd.user_id = c.user_id AND sd.day = c.first_day + 30
)
SELECT
  (SELECT count() FROM cohort) AS cohort_size,
  (SELECT count() FROM retained) AS retained_d30,
  round(100.0 * (SELECT count() FROM retained) / (SELECT count() FROM cohort), 2) AS retention_pct;`,
  });

  await kata(skill, 'sql-product-analytics-013', {
    title: 'Basket pair support among completed orders',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['product-analytics/basket-pairs'],
    hidden_variants: ['ecommerce_v2'],
    hints: [
      'Self-join order_items on the same order_id with item_id_a < item_id_b',
      'Restrict to completed orders; count distinct orders per pair',
    ],
    prompt: `**Basket analysis**: among completed orders in **2025**, find unordered item pairs that appear together.

For each pair of distinct \`item_id\` values on the same completed order, count how many completed orders contain both items. Keep only pairs that appear in **at least 3** completed orders.

Return columns:

- \`item_id_a\` — smaller item_id
- \`item_id_b\` — larger item_id
- \`order_count\` — number of completed orders containing both

Always output \`item_id_a < item_id_b\`. Row order does not matter.`,
    pg: `WITH completed AS (
  SELECT order_id FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
)
SELECT
  a.item_id AS item_id_a,
  b.item_id AS item_id_b,
  count(*)::bigint AS order_count
FROM order_items a
JOIN order_items b
  ON a.order_id = b.order_id
 AND a.item_id < b.item_id
JOIN completed c ON c.order_id = a.order_id
GROUP BY a.item_id, b.item_id
HAVING count(*) >= 3;`,
    ch: `WITH completed AS (
  SELECT order_id FROM orders
  WHERE status = 'completed'
    AND ordered_at >= '2025-01-01'
    AND ordered_at < '2026-01-01'
)
SELECT
  a.item_id AS item_id_a,
  b.item_id AS item_id_b,
  count() AS order_count
FROM order_items a
JOIN order_items b
  ON a.order_id = b.order_id
 AND a.item_id < b.item_id
JOIN completed c ON c.order_id = a.order_id
GROUP BY a.item_id, b.item_id
HAVING count() >= 3;`,
  });

  await quiz(skill, 'sql-product-analytics-q-001', {
    title: 'Mix shift vs cohort change',
    difficulty: 2,
    tags: ['cohorts'],
    prompt: `Average revenue per active user rose this quarter, but every fixed signup cohort is flat. What is the most likely explanation?`,
    answer: 'A mix shift: newer or higher-value cohorts now make up a larger share of actives',
    wrong: [
      'Every individual user must have spent more',
      'Retention day-N must have improved for all cohorts',
      'The database truncated older orders',
    ],
    explanation:
      'Cross-section averages move when the mix of segments changes even if within-cohort behavior is stable. Check cohort composition before celebrating a trend.',
  });

  await quiz(skill, 'sql-product-analytics-q-002', {
    title: 'Survivorship bias',
    difficulty: 2,
    tags: ['cohorts'],
    prompt: `You study only accounts that still have an active subscription today and conclude that early feature adoption predicts long tenure. What bias is most likely?`,
    answer: 'Survivorship bias: churned accounts are missing from the sample',
    wrong: [
      'Simpson’s paradox from averaging rates',
      'Sample ratio mismatch in an A/B assignment',
      'Lookahead bias from using future labels only',
    ],
    explanation:
      'Conditioning on still being active drops the churned population. Feature rates among survivors overstate how helpful early adoption was for everyone who started.',
  });
}

/* -------------------- ab-test-sql -------------------- */
async function abtest() {
  const skill = 'ab-test-sql';
  const hv = ['mobile_game_v2'];

  await kata(skill, 'sql-ab-test-sql-004', {
    title: 'Time-boxed revenue within 7 days of assignment',
    dataset: 'mobile_game',
    difficulty: 4,
    theory_refs: ['ab-test-sql/time-box'],
    hidden_variants: hv,
    float_epsilon: 0.02,
    hints: [
      'Join purchases to ab_assignments on install_id for paywall_v3',
      'Keep purchases with purchased_at in [assigned_at, assigned_at + 7 days) and not refunded',
    ],
    prompt: `For experiment \`paywall_v3\`, compute **time-boxed** revenue: only non-refunded purchases with \`purchased_at\` in the half-open window \`[assigned_at, assigned_at + 7 days)\`.

Return per variant:

- \`variant\`
- \`assigned\` — assigned installs
- \`revenue_7d\` — sum of \`amount_usd\` in the window (0 for installs with no qualifying purchase)
- \`arpi_7d\` — \`revenue_7d / assigned\`, rounded to 4 decimals

Include installs with zero revenue in the denominator. Row order does not matter.`,
    pg: `WITH assigned AS (
  SELECT install_id, variant, assigned_at
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
rev AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0)::numeric AS revenue_7d
  FROM assigned a
  LEFT JOIN purchases p
    ON p.install_id = a.install_id
   AND p.is_refunded = false
   AND p.purchased_at >= a.assigned_at
   AND p.purchased_at < a.assigned_at + interval '7 days'
  GROUP BY a.install_id, a.variant
)
SELECT
  variant,
  count(*)::bigint AS assigned,
  round(sum(revenue_7d), 2) AS revenue_7d,
  round(sum(revenue_7d) / count(*), 4) AS arpi_7d
FROM rev
GROUP BY variant;`,
    ch: `WITH assigned AS (
  SELECT install_id, variant, assigned_at
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
rev AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0) AS revenue_7d
  FROM assigned a
  LEFT JOIN purchases p
    ON p.install_id = a.install_id
   AND p.is_refunded = 0
   AND p.purchased_at >= a.assigned_at
   AND p.purchased_at < a.assigned_at + INTERVAL 7 DAY
  GROUP BY a.install_id, a.variant
)
SELECT
  variant,
  count() AS assigned,
  round(sum(revenue_7d), 2) AS revenue_7d,
  round(sum(revenue_7d) / count(), 4) AS arpi_7d
FROM rev
GROUP BY variant;`,
  });

  await kata(skill, 'sql-ab-test-sql-005', {
    title: 'Capped purchase amount before ARPI',
    dataset: 'mobile_game',
    difficulty: 4,
    theory_refs: ['ab-test-sql/cap-outliers'],
    hidden_variants: hv,
    float_epsilon: 0.02,
    hints: [
      'Sum non-refunded amount_usd per assigned install for paywall_v3 (all time after assignment is fine)',
      'Cap each install revenue at 50 before averaging',
    ],
    prompt: `For \`paywall_v3\`, compute ARPI after **capping** per-install non-refunded purchase totals at **50** USD (values above 50 become 50). Include assigned installs with zero purchases as 0.

Return:

- \`variant\`
- \`assigned\`
- \`capped_revenue\` — sum of capped per-install totals, rounded to 2 decimals
- \`capped_arpi\` — \`capped_revenue / assigned\`, rounded to 4 decimals

Row order does not matter.`,
    pg: `WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
per_install AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0)::numeric AS rev
  FROM assigned a
  LEFT JOIN purchases p ON p.install_id = a.install_id AND p.is_refunded = false
  GROUP BY a.install_id, a.variant
)
SELECT
  variant,
  count(*)::bigint AS assigned,
  round(sum(least(rev, 50)), 2) AS capped_revenue,
  round(sum(least(rev, 50)) / count(*), 4) AS capped_arpi
FROM per_install
GROUP BY variant;`,
    ch: `WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
per_install AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0) AS rev
  FROM assigned a
  LEFT JOIN purchases p ON p.install_id = a.install_id AND p.is_refunded = 0
  GROUP BY a.install_id, a.variant
)
SELECT
  variant,
  count() AS assigned,
  round(sum(least(rev, 50)), 2) AS capped_revenue,
  round(sum(least(rev, 50)) / count(), 4) AS capped_arpi
FROM per_install
GROUP BY variant;`,
  });

  await kata(skill, 'sql-ab-test-sql-006', {
    title: 'First-session conversion vs any-session conversion',
    dataset: 'mobile_game',
    difficulty: 4,
    theory_refs: ['ab-test-sql/first-exposure'],
    hidden_variants: hv,
    float_epsilon: 0.02,
    hints: [
      'First session = earliest started_at per install (tie-break session_id)',
      'First-session converter: non-refunded purchase during that first session window is hard; use purchase on the same UTC day as the first session instead',
    ],
    prompt: `For \`paywall_v3\`, compare two conversion definitions per variant.

An install is a **buyer** if it has any non-refunded purchase.

An install is a **same-day-first-session buyer** if its earliest session's UTC calendar day equals the UTC day of at least one non-refunded purchase.

Return:

- \`variant\`
- \`assigned\`
- \`buyers\`
- \`same_day_first_session_buyers\`
- \`buyer_rate\` — \`100 * buyers / assigned\`, 2 decimals
- \`same_day_rate\` — \`100 * same_day_first_session_buyers / assigned\`, 2 decimals

Row order does not matter.`,
    pg: `WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
first_session AS (
  SELECT DISTINCT ON (install_id) install_id, started_at::date AS first_day
  FROM sessions
  ORDER BY install_id, started_at, session_id
),
buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE is_refunded = false
),
same_day AS (
  SELECT DISTINCT p.install_id
  FROM purchases p
  JOIN first_session f ON f.install_id = p.install_id
  WHERE p.is_refunded = false
    AND p.purchased_at::date = f.first_day
)
SELECT
  a.variant,
  count(*)::bigint AS assigned,
  count(*) FILTER (WHERE b.install_id IS NOT NULL)::bigint AS buyers,
  count(*) FILTER (WHERE s.install_id IS NOT NULL)::bigint AS same_day_first_session_buyers,
  round(100.0 * count(*) FILTER (WHERE b.install_id IS NOT NULL) / count(*), 2) AS buyer_rate,
  round(100.0 * count(*) FILTER (WHERE s.install_id IS NOT NULL) / count(*), 2) AS same_day_rate
FROM assigned a
LEFT JOIN buyers b ON b.install_id = a.install_id
LEFT JOIN same_day s ON s.install_id = a.install_id
GROUP BY a.variant;`,
    ch: `WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
first_session AS (
  SELECT install_id, min(toDate(started_at)) AS first_day
  FROM sessions
  GROUP BY install_id
),
buyers AS (
  SELECT DISTINCT install_id
  FROM purchases
  WHERE is_refunded = 0
),
same_day AS (
  SELECT DISTINCT p.install_id
  FROM purchases p
  JOIN first_session f ON f.install_id = p.install_id
  WHERE p.is_refunded = 0
    AND toDate(p.purchased_at) = f.first_day
)
SELECT
  a.variant,
  count() AS assigned,
  countIf(b.install_id IS NOT NULL) AS buyers,
  countIf(s.install_id IS NOT NULL) AS same_day_first_session_buyers,
  round(100.0 * countIf(b.install_id IS NOT NULL) / count(), 2) AS buyer_rate,
  round(100.0 * countIf(s.install_id IS NOT NULL) / count(), 2) AS same_day_rate
FROM assigned a
LEFT JOIN buyers b ON b.install_id = a.install_id
LEFT JOIN same_day s ON s.install_id = a.install_id
GROUP BY a.variant;`,
  });

  await kata(skill, 'sql-ab-test-sql-007', {
    title: 'Exclude top 1% spenders then recompute ARPI',
    dataset: 'mobile_game',
    difficulty: 4,
    theory_refs: ['ab-test-sql/cap-outliers'],
    hidden_variants: hv,
    float_epsilon: 0.02,
    hints: [
      'Per-install non-refunded revenue for assigned installs',
      'Drop installs at or above the 99th percentile of that revenue (among positive spenders or all installs — use all assigned installs including zeros)',
    ],
    prompt: `For \`paywall_v3\`, compute per-install non-refunded purchase totals (0 if none). Find the **99th percentile** of those totals across all assigned installs (Postgres: \`percentile_cont(0.99)\`; ClickHouse: \`quantileExact(0.99)\`).

Drop installs whose total is **strictly greater than** that percentile, then recompute ARPI on the remaining installs.

Return:

- \`variant\`
- \`kept\` — remaining installs
- \`revenue\` — sum of kept totals, 2 decimals
- \`arpi\` — \`revenue / kept\`, 4 decimals

Row order does not matter.`,
    pg: `WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
per_install AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0)::numeric AS rev
  FROM assigned a
  LEFT JOIN purchases p ON p.install_id = a.install_id AND p.is_refunded = false
  GROUP BY a.install_id, a.variant
),
cut AS (
  SELECT percentile_cont(0.99) WITHIN GROUP (ORDER BY rev) AS p99 FROM per_install
),
kept AS (
  SELECT p.*
  FROM per_install p
  CROSS JOIN cut c
  WHERE p.rev <= c.p99
)
SELECT
  variant,
  count(*)::bigint AS kept,
  round(sum(rev), 2) AS revenue,
  round(sum(rev) / count(*), 4) AS arpi
FROM kept
GROUP BY variant;`,
    ch: `WITH assigned AS (
  SELECT install_id, variant
  FROM ab_assignments
  WHERE experiment_id = 'paywall_v3'
),
per_install AS (
  SELECT a.install_id, a.variant, coalesce(sum(p.amount_usd), 0) AS rev
  FROM assigned a
  LEFT JOIN purchases p ON p.install_id = a.install_id AND p.is_refunded = 0
  GROUP BY a.install_id, a.variant
),
cut AS (
  SELECT quantileExact(0.99)(rev) AS p99 FROM per_install
),
kept AS (
  SELECT p.*
  FROM per_install p
  CROSS JOIN cut c
  WHERE p.rev <= c.p99
)
SELECT
  variant,
  count() AS kept,
  round(sum(rev), 2) AS revenue,
  round(sum(rev) / count(), 4) AS arpi
FROM kept
GROUP BY variant;`,
  });

  await quiz(skill, 'sql-ab-test-sql-q-001', {
    title: 'Natural experiment',
    difficulty: 2,
    tags: ['experiments'],
    prompt: `A country suddenly changes a tax rule and you compare users in that country before vs after, with another country as a reference. What kind of analysis is this closest to?`,
    answer: 'A natural experiment using an external policy change as the assignment',
    wrong: [
      'A classic randomized A/B test with forced assignment',
      'A funnel step-to-step conversion only',
      'A recursive CTE hierarchy walk',
    ],
    explanation:
      'Natural experiments treat an outside shock as if it assigned people to conditions. You still need careful controls; it is not the same as platform randomization.',
  });

  await quiz(skill, 'sql-ab-test-sql-q-002', {
    title: 'Threshold populations',
    difficulty: 2,
    tags: ['experiments'],
    prompt: `Users just below and just above a credit-score cutoff get different product offers by policy. Why might comparing those two thin bands be informative?`,
    answer: 'Near the cutoff, users are similar except for the discontinuous offer, approximating local randomization',
    wrong: [
      'Everyone far from the cutoff is the cleanest control',
      'Threshold rules never create selection effects',
      'SQL cannot express band filters',
    ],
    explanation:
      'Regression discontinuity style thinking: local to the threshold, assignment is as-good-as-random if the score is not perfectly manipulated.',
  });

  await quiz(skill, 'sql-ab-test-sql-q-003', {
    title: 'Why time-box outcomes',
    difficulty: 2,
    tags: ['experiments'],
    prompt: `Why do experiment readouts often restrict metrics to the first N days after assignment?`,
    answer: 'So early and late assignees get a comparable observation window and novelty effects are bounded',
    wrong: [
      'Because SQL cannot join on timestamps without a window',
      'Because SRM checks require a 7-day minimum',
      'Because refunds only exist after day N',
    ],
    explanation:
      'Without a fixed window, users assigned earlier accumulate more calendar time. Time-boxing equalizes exposure length.',
  });

  await quiz(skill, 'sql-ab-test-sql-q-004', {
    title: 'Capping vs dropping outliers',
    difficulty: 2,
    tags: ['experiments'],
    prompt: `A few whales dominate mean revenue in an A/B test. Capping their spend at a high percentile primarily does what?`,
    answer: 'Reduces the influence of extreme values while keeping those users in the sample',
    wrong: [
      'Removes those users from the assignment denominator',
      'Guarantees statistical significance',
      'Converts the metric into a median automatically',
    ],
    explanation:
      'Winsorizing / capping keeps the unit in the experiment and shrinks the tail. Dropping removes them entirely and changes the population.',
  });
}

/* -------------------- strings-patterns -------------------- */
async function strings() {
  const skill = 'strings-patterns';

  await kata(skill, 'sql-strings-patterns-011', {
    title: 'Parse acquisition channel prefix before underscore',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['strings-patterns/parse-normalize'],
    hidden_variants: ['ecommerce_v2'],
    hints: [
      'Split acquisition_channel on the first underscore if present; otherwise keep the whole value',
      'Postgres: split_part; ClickHouse: splitByChar',
    ],
    prompt: `Treat \`users.acquisition_channel\` as a label that may contain an underscore. The **channel family** is the substring before the first underscore; if there is no underscore, the family is the whole string.

Count users by channel family.

Return:

- \`channel_family\`
- \`user_count\`

Row order does not matter.`,
    pg: `SELECT
  split_part(acquisition_channel, '_', 1) AS channel_family,
  count(*)::bigint AS user_count
FROM users
GROUP BY 1;`,
    ch: `SELECT
  splitByChar('_', acquisition_channel)[1] AS channel_family,
  count() AS user_count
FROM users
GROUP BY channel_family;`,
  });

  await kata(skill, 'sql-strings-patterns-012', {
    title: 'Normalize landing page before counting',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['strings-patterns/parse-normalize'],
    hidden_variants: ['ecommerce_v2'],
    hints: [
      'Lowercase, strip trailing slash except for root /, map NULL to unknown',
      'Then group and count sessions',
    ],
    prompt: `Normalize \`sessions.landing_page\` before counting:

1. NULL → \`'unknown'\`
2. lower-case the value
3. if the value is not \`/\` and ends with \`/\`, remove the trailing slash

Then count sessions per normalized page.

Return:

- \`landing_page\`
- \`session_count\`

Row order does not matter.`,
    pg: `WITH norm AS (
  SELECT
    CASE
      WHEN landing_page IS NULL THEN 'unknown'
      ELSE (
        CASE
          WHEN lower(landing_page) <> '/' AND right(lower(landing_page), 1) = '/'
            THEN left(lower(landing_page), length(lower(landing_page)) - 1)
          ELSE lower(landing_page)
        END
      )
    END AS landing_page
  FROM sessions
)
SELECT landing_page, count(*)::bigint AS session_count
FROM norm
GROUP BY 1;`,
    ch: `WITH norm AS (
  SELECT
    multiIf(
      landing_page IS NULL, 'unknown',
      lower(landing_page) != '/' AND endsWith(lower(landing_page), '/'),
        substring(lower(landing_page), 1, length(lower(landing_page)) - 1),
      lower(landing_page)
    ) AS landing_page
  FROM sessions
)
SELECT landing_page, count() AS session_count
FROM norm
GROUP BY landing_page;`,
  });

  await quiz(skill, 'sql-strings-patterns-q-001', {
    title: 'When SQL text analysis stops',
    difficulty: 2,
    tags: ['text'],
    prompt: `You need topic clusters and sentiment scores for tens of thousands of free-text support tickets. What is the best next step after light SQL cleaning?`,
    answer: 'Export a cleaned table and use a language model or NLP library outside SQL for topics and sentiment',
    wrong: [
      'Write a recursive CTE that invents topics from LIKE patterns alone',
      'Store each ticket as a separate schema',
      'Replace all text with NTILE buckets',
    ],
    explanation:
      'SQL is strong for parsing, normalizing, and counting tokens. Open-ended semantic tasks belong in dedicated NLP tooling after SQL shapes the input.',
  });
}

/* -------------------- sql-anomalies -------------------- */
async function anomalies() {
  const skill = 'sql-anomalies';
  await writeText(
    sql(skill, 'theory.md'),
    `# SQL anomalies and outliers

An anomaly is a value, count, or gap that looks different enough to investigate. SQL will not decide “fraud” for you; it surfaces candidates.

## Sort extremes

Start simple: \`ORDER BY metric DESC LIMIT 20\`. Extreme rows often explain themselves (test accounts, currency mistakes, logging bugs).

## Percentiles and IQR

The interquartile range is \`Q3 - Q1\`. A common fence is:

\`\`\`text
low  = Q1 - 1.5 * IQR
high = Q3 + 1.5 * IQR
\`\`\`

Postgres: \`percentile_cont(0.25) WITHIN GROUP (ORDER BY x)\`.  
ClickHouse: \`quantileExact(0.25)(x)\`.

## Z-scores

\`\`\`text
z = (x - avg(x)) / nullif(stddev_samp(x), 0)
\`\`\`

Values with \`|z| > 3\` are conventional flags. Skewed metrics make z-scores noisy — prefer percentiles then.

## Frequency spikes

Group by day / category and compare to a baseline (prior week average, overall mean). A count can be anomalous even when every individual value looks normal.

## Absence of data

Missing days on a spine, sudden zeros, or a category that vanishes are anomalies of **absence**. Use a calendar or expected dimension list and anti-join.

## Handling

| Move | When |
| --- | --- |
| Investigate | First response — check lineage and definitions |
| Drop | Confirmed bad rows that should not be in the population |
| Replace / cap (winsorize) | Keep the unit, shrink the tail for means |
| Rescale | Log / roots when the model needs less skew |

Never delete outliers solely because they move a KPI you like.

## Profiling add-ons

Histograms (\`width_bucket\` / \`floor(x / bin) * bin\`), duplicate rates, and \`mod(id, n) = 0\` samples help size problems before a BI export. Drop identifier columns from analysis extracts when privacy matters.
`,
  );

  await kata(skill, 'sql-anomalies-001', {
    title: 'IQR fences for item prices',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['sql-anomalies/iqr'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'Compute Q1 and Q3 of items.price with percentile_cont / quantileExact',
      'Fence = Q1 - 1.5*IQR and Q3 + 1.5*IQR; flag prices outside',
    ],
    prompt: `Using all rows in \`items\`, compute the **1.5×IQR** fences on \`price\`.

Return one row:

- \`q1\` — 25th percentile of price, 2 decimals
- \`q3\` — 75th percentile of price, 2 decimals
- \`iqr\` — \`q3 - q1\`, 2 decimals
- \`low_fence\` — \`q1 - 1.5 * iqr\`, 2 decimals
- \`high_fence\` — \`q3 + 1.5 * iqr\`, 2 decimals
- \`outlier_count\` — number of items with \`price < low_fence\` or \`price > high_fence\``,
    pg: `WITH stats AS (
  SELECT
    percentile_cont(0.25) WITHIN GROUP (ORDER BY price) AS q1,
    percentile_cont(0.75) WITHIN GROUP (ORDER BY price) AS q3
  FROM items
),
fences AS (
  SELECT
    q1,
    q3,
    (q3 - q1) AS iqr,
    q1 - 1.5 * (q3 - q1) AS low_fence,
    q3 + 1.5 * (q3 - q1) AS high_fence
  FROM stats
)
SELECT
  round(f.q1::numeric, 2) AS q1,
  round(f.q3::numeric, 2) AS q3,
  round(f.iqr::numeric, 2) AS iqr,
  round(f.low_fence::numeric, 2) AS low_fence,
  round(f.high_fence::numeric, 2) AS high_fence,
  (SELECT count(*) FROM items i WHERE i.price < f.low_fence OR i.price > f.high_fence)::bigint AS outlier_count
FROM fences f;`,
    ch: `WITH stats AS (
  SELECT
    quantileExact(0.25)(price) AS q1,
    quantileExact(0.75)(price) AS q3
  FROM items
),
fences AS (
  SELECT
    q1,
    q3,
    (q3 - q1) AS iqr,
    q1 - 1.5 * (q3 - q1) AS low_fence,
    q3 + 1.5 * (q3 - q1) AS high_fence
  FROM stats
)
SELECT
  round(f.q1, 2) AS q1,
  round(f.q3, 2) AS q3,
  round(f.iqr, 2) AS iqr,
  round(f.low_fence, 2) AS low_fence,
  round(f.high_fence, 2) AS high_fence,
  (SELECT count() FROM items i WHERE i.price < f.low_fence OR i.price > f.high_fence) AS outlier_count
FROM fences f;`,
  });

  await kata(skill, 'sql-anomalies-002', {
    title: 'Z-score flag for item prices',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['sql-anomalies/z-score'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'avg and stddev_samp (Postgres) / stddevSamp (ClickHouse) over items.price',
      'Flag abs(z) > 3',
    ],
    prompt: `Flag \`items\` whose \`price\` has absolute **z-score** greater than 3, using the sample standard deviation over all item prices.

Return:

- \`item_id\`
- \`price\`
- \`z_score\` — \`(price - mean) / stddev\`, rounded to 3 decimals

Only outlier rows. Row order does not matter.`,
    pg: `WITH stats AS (
  SELECT avg(price)::numeric AS mu, stddev_samp(price)::numeric AS sigma FROM items
)
SELECT
  i.item_id,
  i.price,
  round(((i.price - s.mu) / nullif(s.sigma, 0))::numeric, 3) AS z_score
FROM items i
CROSS JOIN stats s
WHERE abs((i.price - s.mu) / nullif(s.sigma, 0)) > 3;`,
    ch: `WITH stats AS (
  SELECT avg(price) AS mu, stddevSamp(price) AS sigma FROM items
)
SELECT
  i.item_id,
  i.price,
  round((i.price - s.mu) / nullIf(s.sigma, 0), 3) AS z_score
FROM items i
CROSS JOIN stats s
WHERE abs((i.price - s.mu) / nullIf(s.sigma, 0)) > 3;`,
  });

  await kata(skill, 'sql-anomalies-003', {
    title: 'Daily cancelled-order spikes vs prior 7-day average',
    dataset: 'ecommerce',
    difficulty: 4,
    theory_refs: ['sql-anomalies/frequency-spikes'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'Daily cancelled-order counts for 2025-Q4 on a spine',
      'Compare each day to the average of the previous 7 calendar days; flag when cancelled > 2.0 * that average',
    ],
    prompt: `For each calendar day in **Q4 2025**, count **cancelled** orders. Compare to the **average cancelled-order count of the previous 7 calendar days** (use a date spine so missing days are 0).

Return days where \`cancelled > 2.0 * avg_prior_7\` (and \`avg_prior_7\` is not null — skip the first 7 spine days).

Columns:

- \`day\` — \`YYYY-MM-DD\`
- \`cancelled\`
- \`avg_prior_7\` — rounded to 2 decimals
- \`ratio\` — \`cancelled / avg_prior_7\`, rounded to 3 decimals

Row order does not matter.`,
    pg: `WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
),
daily AS (
  SELECT ordered_at::date AS d, count(*)::bigint AS cancelled
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY 1
),
filled AS (
  SELECT c.d, coalesce(daily.cancelled, 0)::bigint AS cancelled
  FROM calendar c
  LEFT JOIN daily ON daily.d = c.d
),
scored AS (
  SELECT
    d,
    cancelled,
    avg(cancelled) OVER (
      ORDER BY d
      ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING
    ) AS avg_prior_7
  FROM filled
)
SELECT
  to_char(d, 'YYYY-MM-DD') AS day,
  cancelled,
  round(avg_prior_7::numeric, 2) AS avg_prior_7,
  round((cancelled / avg_prior_7)::numeric, 3) AS ratio
FROM scored
WHERE avg_prior_7 IS NOT NULL
  AND cancelled > 2.0 * avg_prior_7;`,
    ch: `WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
),
daily AS (
  SELECT toDate(ordered_at) AS d, count() AS cancelled
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
  GROUP BY d
),
filled AS (
  SELECT c.d, coalesce(daily.cancelled, 0) AS cancelled
  FROM calendar c
  LEFT JOIN daily ON daily.d = c.d
),
scored AS (
  SELECT
    d,
    cancelled,
    avg(cancelled) OVER (
      ORDER BY d
      ROWS BETWEEN 7 PRECEDING AND 1 PRECEDING
    ) AS avg_prior_7
  FROM filled
)
SELECT
  formatDateTime(d, '%Y-%m-%d') AS day,
  cancelled,
  round(avg_prior_7, 2) AS avg_prior_7,
  round(cancelled / avg_prior_7, 3) AS ratio
FROM scored
WHERE avg_prior_7 IS NOT NULL
  AND cancelled > 2.0 * avg_prior_7;`,
  });

  await kata(skill, 'sql-anomalies-004', {
    title: 'Missing days with cancelled orders expected',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['sql-anomalies/absence'],
    hidden_variants: ['ecommerce_v2'],
    hints: [
      'Spine Q4 2025; anti-join days that have zero cancelled orders',
    ],
    prompt: `List calendar days in **Q4 2025** that have **zero cancelled** orders (an anomaly of absence).

Return:

- \`day\` — \`YYYY-MM-DD\`

Row order does not matter.`,
    pg: `WITH calendar AS (
  SELECT generate_series(date '2025-10-01', date '2025-12-31', interval '1 day')::date AS d
),
active AS (
  SELECT DISTINCT ordered_at::date AS d
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
)
SELECT to_char(c.d, 'YYYY-MM-DD') AS day
FROM calendar c
LEFT JOIN active a ON a.d = c.d
WHERE a.d IS NULL;`,
    ch: `WITH calendar AS (
  SELECT toDate('2025-10-01') + arrayJoin(range(92)) AS d
),
active AS (
  SELECT DISTINCT toDate(ordered_at) AS d
  FROM orders
  WHERE status = 'cancelled'
    AND ordered_at >= '2025-10-01'
    AND ordered_at < '2026-01-01'
)
SELECT formatDateTime(c.d, '%Y-%m-%d') AS day
FROM calendar c
LEFT JOIN active a ON a.d = c.d
WHERE a.d IS NULL;`,
  });

  await kata(skill, 'sql-anomalies-005', {
    title: 'Winsorize item prices at 5th and 95th percentiles',
    dataset: 'ecommerce',
    difficulty: 3,
    theory_refs: ['sql-anomalies/winsorize'],
    hidden_variants: ['ecommerce_v2'],
    float_epsilon: 0.02,
    hints: [
      'Compute p05 and p95 once; clamp price into [p05, p95]',
      'Return average of winsorized prices',
    ],
    prompt: `Winsorize \`items.price\` at the **5th and 95th** percentiles (clamp values below p05 up to p05 and above p95 down to p95).

Return one row:

- \`p05\` — 2 decimals
- \`p95\` — 2 decimals
- \`avg_raw\` — average of original prices, 2 decimals
- \`avg_winsorized\` — average after clamping, 2 decimals`,
    pg: `WITH stats AS (
  SELECT
    percentile_cont(0.05) WITHIN GROUP (ORDER BY price) AS p05,
    percentile_cont(0.95) WITHIN GROUP (ORDER BY price) AS p95,
    avg(price) AS avg_raw
  FROM items
)
SELECT
  round(s.p05::numeric, 2) AS p05,
  round(s.p95::numeric, 2) AS p95,
  round(s.avg_raw::numeric, 2) AS avg_raw,
  round(avg(least(greatest(i.price, s.p05), s.p95))::numeric, 2) AS avg_winsorized
FROM items i
CROSS JOIN stats s
GROUP BY s.p05, s.p95, s.avg_raw;`,
    ch: `WITH stats AS (
  SELECT
    quantileExact(0.05)(price) AS p05,
    quantileExact(0.95)(price) AS p95,
    avg(price) AS avg_raw
  FROM items
)
SELECT
  round(s.p05, 2) AS p05,
  round(s.p95, 2) AS p95,
  round(s.avg_raw, 2) AS avg_raw,
  round(avg(least(greatest(i.price, s.p05), s.p95)), 2) AS avg_winsorized
FROM items i
CROSS JOIN stats s
GROUP BY s.p05, s.p95, s.avg_raw;`,
  });

  await kata(skill, 'sql-anomalies-006', {
    title: 'Modulo sample of users for a downstream extract',
    dataset: 'ecommerce',
    difficulty: 2,
    theory_refs: ['sql-anomalies/sampling'],
    hidden_variants: ['ecommerce_v2'],
    hints: ['Keep user_id where user_id % 20 = 0', 'Count and report share of all users'],
    prompt: `Build a **1/20 sample** of users with \`user_id % 20 = 0\` (stable modulo sample).

Return one row:

- \`sample_users\` — count in the sample
- \`all_users\` — total users
- \`sample_pct\` — \`100 * sample_users / all_users\`, 2 decimals`,
    pg: `SELECT
  count(*) FILTER (WHERE user_id % 20 = 0)::bigint AS sample_users,
  count(*)::bigint AS all_users,
  round(100.0 * count(*) FILTER (WHERE user_id % 20 = 0) / count(*), 2) AS sample_pct
FROM users;`,
    ch: `SELECT
  countIf(user_id % 20 = 0) AS sample_users,
  count() AS all_users,
  round(100.0 * countIf(user_id % 20 = 0) / count(), 2) AS sample_pct
FROM users;`,
  });

  await quiz(skill, 'sql-anomalies-q-001', {
    title: 'Investigate first',
    difficulty: 1,
    tags: ['anomalies'],
    prompt: `A daily order count is 4× the prior week for one day. What should you do first?`,
    answer: 'Investigate lineage and definitions before deleting or capping rows',
    wrong: [
      'Delete that day from every dashboard permanently',
      'Multiply all other days by 4 to match',
      'Switch the warehouse off',
    ],
    explanation:
      'Spikes can be real campaigns, delayed loads, or duplicate pipelines. Investigate before transforming.',
  });

  await quiz(skill, 'sql-anomalies-q-002', {
    title: 'Drop vs winsorize',
    difficulty: 2,
    tags: ['anomalies'],
    prompt: `When is **dropping** an outlier more appropriate than winsorizing it?`,
    answer: 'When the row is confirmed invalid and should not be in the analysis population',
    wrong: [
      'Whenever it moves the mean in a direction you dislike',
      'Whenever |z| > 1',
      'Whenever the BI tool cannot plot it',
    ],
    explanation:
      'Drop when the observation is erroneous or out of scope. Winsorize when the unit is valid but the extreme value should not dominate a mean.',
  });

  await quiz(skill, 'sql-anomalies-q-003', {
    title: 'Absence anomaly',
    difficulty: 2,
    tags: ['anomalies'],
    prompt: `Which pattern is best detected with a date spine and an anti-join?`,
    answer: 'Calendar days with no events at all',
    wrong: [
      'The maximum price in a catalog',
      'A single row with a NULL email',
      'The mode of a categorical column',
    ],
    explanation:
      'Absence only shows up when you generate expected keys and look for misses.',
  });

  await quiz(skill, 'sql-anomalies-q-004', {
    title: 'Aggregate before BI',
    difficulty: 2,
    tags: ['profiling'],
    prompt: `A dashboard tool will plot daily revenue for two years. Why aggregate in SQL first?`,
    answer: 'So the BI tool scans a small daily series instead of re-aggregating every raw order on each load',
    wrong: [
      'Because BI tools cannot draw line charts',
      'Because daily grain is illegal in warehouses',
      'Because averages are impossible in SQL',
    ],
    explanation:
      'Push heavy aggregation to the warehouse; ship the grain the chart needs.',
  });

  await quiz(skill, 'sql-anomalies-q-005', {
    title: 'PII in extracts',
    difficulty: 2,
    tags: ['profiling'],
    prompt: `You are building a general-purpose analysis extract for a wide team. What should you avoid selecting by default?`,
    answer: 'Direct identifiers such as email and exact street address when they are not required',
    wrong: [
      'Aggregated country codes needed for the analysis',
      'Order amounts rounded to cents',
      'Signup month used for cohorts',
    ],
    explanation:
      'Minimize PII in broadly shared extracts. Keep only fields the analysis needs.',
  });

  await quiz(skill, 'sql-anomalies-q-006', {
    title: 'Z-score caveat',
    difficulty: 2,
    tags: ['anomalies'],
    prompt: `Why can z-scores mislead on a heavily right-skewed revenue metric?`,
    answer: 'Mean and standard deviation are pulled by the tail, so thresholds become unstable',
    wrong: [
      'Z-scores require a primary key',
      'Standard deviation is undefined for positive numbers',
      'SQL cannot compute averages of revenue',
    ],
    explanation:
      'Prefer percentile fences or log scale when the distribution is skewed.',
  });
}

async function main() {
  await dates();
  await product();
  await abtest();
  await strings();
  await anomalies();
  console.log('sql-analysis-patterns content written');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
