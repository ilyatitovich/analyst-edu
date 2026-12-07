export const CLASSIC_MEDIUM = [
  {
    id: 'sqli-classic-medium-001',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Nth highest salary per department (n=2)',
    tags: ['windows', 'ranking'],
    prompt:
      'For each department, return employees with dense rank 2 by salary descending (ignore NULL salaries).\nColumns: `dept_id`, `emp_id`, `salary`.',
    hints: ['DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC)'],
    pg: `SELECT dept_id, emp_id, salary
FROM (
  SELECT dept_id, emp_id, salary,
         DENSE_RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
  FROM employees
  WHERE salary IS NOT NULL
) t
WHERE dr = 2;`,
    ch: `SELECT dept_id, emp_id, salary
FROM (
  SELECT dept_id, emp_id, salary,
         dense_rank() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS dr
  FROM employees
  WHERE salary IS NOT NULL
) t
WHERE dr = 2;`,
  },
  {
    id: 'sqli-classic-medium-002',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Top 3 products by revenue',
    tags: ['top-n', 'aggregation'],
    prompt:
      'Return the top 3 `product_id` values by total revenue (`sum(quantity * price)` via products.price). Columns: `product_id`, `revenue`. Order by revenue DESC.',
    hints: ['JOIN sales to products; ORDER BY LIMIT'],
    orderSensitive: true,
    pg: `SELECT p.product_id, SUM(s.quantity * p.price) AS revenue
FROM sales s
JOIN products p ON p.product_id = s.product_id
GROUP BY p.product_id
ORDER BY revenue DESC
LIMIT 3;`,
    ch: `SELECT p.product_id, sum(s.quantity * p.price) AS revenue
FROM sales s
INNER JOIN products p ON p.product_id = s.product_id
GROUP BY p.product_id
ORDER BY revenue DESC
LIMIT 3;`,
  },
  {
    id: 'sqli-classic-medium-003',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Running total of transactions per employee',
    tags: ['windows', 'running-total'],
    prompt:
      'For transactions with `emp_id <= 20`, return `txn_id`, `emp_id`, `txn_date`, `amount`, and `running_total` = sum of amounts for that employee ordered by txn_date, txn_id.',
    hints: ['SUM() OVER (PARTITION BY emp_id ORDER BY …)'],
    orderSensitive: true,
    pg: `SELECT txn_id, emp_id, txn_date, amount,
       SUM(amount) OVER (
         PARTITION BY emp_id
         ORDER BY txn_date, txn_id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_total
FROM transactions
WHERE emp_id <= 20
ORDER BY emp_id, txn_date, txn_id;`,
    ch: `SELECT txn_id, emp_id, txn_date, amount,
       sum(amount) OVER (
         PARTITION BY emp_id
         ORDER BY txn_date, txn_id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS running_total
FROM transactions
WHERE emp_id <= 20
ORDER BY emp_id, txn_date, txn_id;`,
  },
  {
    id: 'sqli-classic-medium-004',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Month-over-month sales revenue',
    tags: ['dates', 'windows'],
    prompt:
      'Monthly revenue = sum(quantity * products.price). Return `month_start`, `revenue`, `prev_revenue` (lag), ordered by month.',
    hints: ['date_trunc; LAG'],
    orderSensitive: true,
    dialects: ['postgres'],
    pg: `WITH monthly AS (
  SELECT date_trunc('month', s.sold_at)::date AS month_start,
         SUM(s.quantity * p.price) AS revenue
  FROM sales s
  JOIN products p ON p.product_id = s.product_id
  GROUP BY 1
)
SELECT month_start, revenue,
       LAG(revenue) OVER (ORDER BY month_start) AS prev_revenue
FROM monthly
ORDER BY month_start;`,
  },
  {
    id: 'sqli-classic-medium-005',
    skill: 'iv-classic-medium',
    difficulty: 4,
    dataset: 'interview',
    title: 'Employees with 3+ consecutive login days',
    tags: ['gaps-islands', 'dates'],
    prompt:
      'Return distinct `emp_id` for employees who have at least one streak of 3 consecutive calendar login days (use distinct dates).',
    hints: ['Islands: date - row_number'],
    dialects: ['postgres'],
    pg: `WITH days AS (
  SELECT DISTINCT emp_id, login_date
  FROM logins
),
marked AS (
  SELECT emp_id, login_date,
         login_date - (ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY login_date))::int AS grp
  FROM days
),
streaks AS (
  SELECT emp_id, count(*) AS streak_len
  FROM marked
  GROUP BY emp_id, grp
)
SELECT DISTINCT emp_id
FROM streaks
WHERE streak_len >= 3;`,
  },
  {
    id: 'sqli-classic-medium-006',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'First purchase per customer',
    tags: ['windows', 'dedupe'],
    prompt:
      'Return `customer_id`, `sale_id`, `sold_at` for each customer\'s earliest sale (tie-break lowest sale_id).',
    hints: ['ROW_NUMBER()'],
    pg: `SELECT customer_id, sale_id, sold_at
FROM (
  SELECT customer_id, sale_id, sold_at,
         ROW_NUMBER() OVER (PARTITION BY customer_id ORDER BY sold_at, sale_id) AS rn
  FROM sales
) t
WHERE rn = 1;`,
    ch: `SELECT customer_id, sale_id, sold_at
FROM (
  SELECT customer_id, sale_id, sold_at,
         row_number() OVER (PARTITION BY customer_id ORDER BY sold_at, sale_id) AS rn
  FROM sales
) t
WHERE rn = 1;`,
  },
  {
    id: 'sqli-classic-medium-007',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Median employee salary',
    tags: ['aggregation'],
    prompt: 'Return `median_salary` across non-null employee salaries.',
    mode: 'scalar',
    hints: ['percentile_cont / median'],
    pg: `SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY salary)::numeric AS median_salary
FROM employees
WHERE salary IS NOT NULL;`,
    ch: `SELECT median(salary) AS median_salary
FROM employees
WHERE salary IS NOT NULL;`,
  },
  {
    id: 'sqli-classic-medium-008',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Pivot scores to columns',
    tags: ['pivot', 'case'],
    prompt:
      'Pivot `scores` so each student is one row with columns `student_id`, `math`, `physics`, `english` (NULL if missing).',
    hints: ['MAX(CASE WHEN subject = …)'],
    pg: `SELECT student_id,
       MAX(CASE WHEN subject = 'math' THEN score END) AS math,
       MAX(CASE WHEN subject = 'physics' THEN score END) AS physics,
       MAX(CASE WHEN subject = 'english' THEN score END) AS english
FROM scores
GROUP BY student_id;`,
    ch: `SELECT student_id,
       maxIf(score, subject = 'math') AS math,
       maxIf(score, subject = 'physics') AS physics,
       maxIf(score, subject = 'english') AS english
FROM scores
GROUP BY student_id;`,
  },
  {
    id: 'sqli-classic-medium-009',
    skill: 'iv-classic-medium',
    difficulty: 4,
    dataset: 'interview',
    title: 'Rolling 7-day sales revenue',
    tags: ['windows', 'dates'],
    prompt:
      'Daily revenue from sales*product price. Return `day`, `revenue`, `revenue_7d` = sum of revenue over the current day and 6 preceding days (by calendar day axis of days that have sales).',
    hints: ['Aggregate per day then window frame'],
    orderSensitive: true,
    dialects: ['postgres'],
    pg: `WITH daily AS (
  SELECT s.sold_at AS day, SUM(s.quantity * p.price) AS revenue
  FROM sales s
  JOIN products p ON p.product_id = s.product_id
  GROUP BY s.sold_at
)
SELECT day, revenue,
       SUM(revenue) OVER (
         ORDER BY day
         ROWS BETWEEN 6 PRECEDING AND CURRENT ROW
       ) AS revenue_7d
FROM daily
ORDER BY day;`,
  },
  {
    id: 'sqli-classic-medium-010',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Percent of total salary by department',
    tags: ['windows'],
    prompt:
      'For each employee with non-null salary, return `emp_id`, `dept_id`, `salary`, `pct_of_dept` = salary / sum(salary) in department.',
    hints: ['salary / SUM(salary) OVER (PARTITION BY dept_id)'],
    pg: `SELECT emp_id, dept_id, salary,
       salary / SUM(salary) OVER (PARTITION BY dept_id) AS pct_of_dept
FROM employees
WHERE salary IS NOT NULL;`,
    ch: `SELECT emp_id, dept_id, salary,
       salary / sum(salary) OVER (PARTITION BY dept_id) AS pct_of_dept
FROM employees
WHERE salary IS NOT NULL;`,
  },
  {
    id: 'sqli-classic-medium-011',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Latest salary history row',
    tags: ['dedupe', 'windows'],
    prompt:
      'For each emp_id in salary_history, keep the row with the latest valid_from. Return `emp_id`, `salary`, `valid_from`, `valid_to`.',
    hints: ['ROW_NUMBER'],
    pg: `SELECT emp_id, salary, valid_from, valid_to
FROM (
  SELECT *,
         ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY valid_from DESC) AS rn
  FROM salary_history
) t
WHERE rn = 1;`,
    ch: `SELECT emp_id, salary, valid_from, valid_to
FROM (
  SELECT *,
         row_number() OVER (PARTITION BY emp_id ORDER BY valid_from DESC) AS rn
  FROM salary_history
) t
WHERE rn = 1;`,
  },
  {
    id: 'sqli-classic-medium-012',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Mutual follows',
    tags: ['self-join'],
    prompt:
      'Return pairs `user_a`, `user_b` that follow each other, with `user_a < user_b` to avoid duplicates.',
    hints: ['Join follows to itself'],
    pg: `SELECT f1.follower_id AS user_a, f1.followee_id AS user_b
FROM follows f1
JOIN follows f2
  ON f1.follower_id = f2.followee_id
 AND f1.followee_id = f2.follower_id
WHERE f1.follower_id < f1.followee_id;`,
    ch: `SELECT f1.follower_id AS user_a, f1.followee_id AS user_b
FROM follows f1
INNER JOIN follows f2
  ON f1.follower_id = f2.followee_id
 AND f1.followee_id = f2.follower_id
WHERE f1.follower_id < f1.followee_id;`,
  },
  {
    id: 'sqli-classic-medium-013',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Department salary stats',
    tags: ['aggregation'],
    prompt:
      'Per dept_id with at least one non-null salary: `dept_id`, `avg_salary`, `max_salary`, `emp_count`.',
    hints: ['GROUP BY'],
    pg: `SELECT dept_id,
       avg(salary) AS avg_salary,
       max(salary) AS max_salary,
       count(*)::bigint AS emp_count
FROM employees
WHERE salary IS NOT NULL
GROUP BY dept_id;`,
    ch: `SELECT dept_id,
       avg(salary) AS avg_salary,
       max(salary) AS max_salary,
       count() AS emp_count
FROM employees
WHERE salary IS NOT NULL
GROUP BY dept_id;`,
  },
  {
    id: 'sqli-classic-medium-014',
    skill: 'iv-classic-medium',
    difficulty: 4,
    dataset: 'interview',
    title: 'Customers with purchases in 2+ categories',
    tags: ['aggregation', 'joins'],
    prompt:
      'Return `customer_id` for customers who bought products in at least 2 distinct categories.',
    hints: ['COUNT(DISTINCT category)'],
    pg: `SELECT s.customer_id
FROM sales s
JOIN products p ON p.product_id = s.product_id
GROUP BY s.customer_id
HAVING count(DISTINCT p.category) >= 2;`,
    ch: `SELECT s.customer_id
FROM sales s
INNER JOIN products p ON p.product_id = s.product_id
GROUP BY s.customer_id
HAVING uniqExact(p.category) >= 2;`,
  },
  {
    id: 'sqli-classic-medium-015',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Rank employees within department',
    tags: ['windows'],
    prompt:
      'Return `emp_id`, `dept_id`, `salary`, `salary_rank` using RANK() by salary DESC within dept (NULL salaries excluded).',
    hints: ['RANK() OVER'],
    pg: `SELECT emp_id, dept_id, salary,
       RANK() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank
FROM employees
WHERE salary IS NOT NULL;`,
    ch: `SELECT emp_id, dept_id, salary,
       rank() OVER (PARTITION BY dept_id ORDER BY salary DESC) AS salary_rank
FROM employees
WHERE salary IS NOT NULL;`,
  },
  {
    id: 'sqli-classic-medium-016',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Yearly hire counts',
    tags: ['dates', 'aggregation'],
    prompt: 'Return `hire_year`, `hires` counting employees by year of hire_date.',
    hints: ['EXTRACT(YEAR FROM hire_date)'],
    pg: `SELECT EXTRACT(YEAR FROM hire_date)::int AS hire_year,
       count(*)::bigint AS hires
FROM employees
GROUP BY 1;`,
    ch: `SELECT toYear(hire_date) AS hire_year,
       count() AS hires
FROM employees
GROUP BY hire_year;`,
  },
  {
    id: 'sqli-classic-medium-017',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Average transaction amount by employee',
    tags: ['aggregation'],
    prompt: 'Return `emp_id`, `avg_amount`, `txn_count` from transactions.',
    hints: ['GROUP BY emp_id'],
    pg: `SELECT emp_id, avg(amount) AS avg_amount, count(*)::bigint AS txn_count
FROM transactions
GROUP BY emp_id;`,
    ch: `SELECT emp_id, avg(amount) AS avg_amount, count() AS txn_count
FROM transactions
GROUP BY emp_id;`,
  },
  {
    id: 'sqli-classic-medium-018',
    skill: 'iv-classic-medium',
    difficulty: 4,
    dataset: 'interview',
    title: 'Gap between consecutive logins',
    tags: ['windows', 'dates'],
    prompt:
      'Using distinct login dates for employees with `emp_id <= 50`, return rows where the gap to the previous login is at least 7 days.\nColumns: `emp_id`, `login_date`, `prev_login`, `gap_days`.',
    hints: ['LAG(login_date)'],
    dialects: ['postgres'],
    pg: `WITH days AS (
  SELECT DISTINCT emp_id, login_date FROM logins WHERE emp_id <= 50
),
lagged AS (
  SELECT emp_id, login_date,
         LAG(login_date) OVER (PARTITION BY emp_id ORDER BY login_date) AS prev_login
  FROM days
)
SELECT emp_id, login_date, prev_login,
       (login_date - prev_login) AS gap_days
FROM lagged
WHERE prev_login IS NOT NULL
  AND (login_date - prev_login) >= 7;`,
  },
  {
    id: 'sqli-classic-medium-019',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Category revenue share',
    tags: ['windows', 'aggregation'],
    prompt:
      'Return `category`, `revenue`, `pct_of_total` where revenue is sum(quantity*price) and pct is share of all revenue.',
    hints: ['GROUP BY then window sum'],
    pg: `WITH cat AS (
  SELECT p.category, SUM(s.quantity * p.price) AS revenue
  FROM sales s
  JOIN products p ON p.product_id = s.product_id
  GROUP BY p.category
)
SELECT category, revenue,
       revenue / SUM(revenue) OVER () AS pct_of_total
FROM cat;`,
    ch: `WITH cat AS (
  SELECT p.category, sum(s.quantity * p.price) AS revenue
  FROM sales s
  INNER JOIN products p ON p.product_id = s.product_id
  GROUP BY p.category
)
SELECT category, revenue,
       revenue / sum(revenue) OVER () AS pct_of_total
FROM cat;`,
  },
  {
    id: 'sqli-classic-medium-020',
    skill: 'iv-classic-medium',
    difficulty: 3,
    dataset: 'interview',
    title: 'Employees hired before their manager',
    tags: ['self-join'],
    prompt:
      'Return `emp_id`, `name` for employees hired strictly earlier than their manager.',
    hints: ['Self-join on manager_id compare hire_date'],
    pg: `SELECT e.emp_id, e.name
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
WHERE e.hire_date < m.hire_date;`,
    ch: `SELECT e.emp_id, e.name
FROM employees e
INNER JOIN employees m ON e.manager_id = m.emp_id
WHERE e.hire_date < m.hire_date;`,
  },
];

export const CLASSIC_HARD = [
  {
    id: 'sqli-classic-hard-001',
    skill: 'iv-classic-hard',
    difficulty: 5,
    dataset: 'interview',
    title: 'Longest login streak per employee',
    tags: ['gaps-islands'],
    prompt:
      'Using distinct login dates, return `emp_id`, `longest_streak` (max consecutive calendar days).',
    hints: ['date - row_number grouping'],
    dialects: ['postgres'],
    pg: `WITH days AS (
  SELECT DISTINCT emp_id, login_date FROM logins
),
marked AS (
  SELECT emp_id, login_date,
         login_date - (ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY login_date))::int AS grp
  FROM days
),
streaks AS (
  SELECT emp_id, count(*) AS streak_len
  FROM marked
  GROUP BY emp_id, grp
)
SELECT emp_id, max(streak_len)::bigint AS longest_streak
FROM streaks
GROUP BY emp_id;`,
  },
  {
    id: 'sqli-classic-hard-002',
    skill: 'iv-classic-hard',
    difficulty: 5,
    dataset: 'interview',
    title: 'Sessionize events (30-minute gap)',
    tags: ['sessionization'],
    prompt:
      'For `user_id` between 1 and 20, assign a `session_id` per user that increments when the gap from the previous event is >= 30 minutes.\nReturn `event_id`, `user_id`, `event_at`, `session_id` (session_id unique per user starting at 1 in time order).',
    hints: ['LAG + cumulative sum of is_new flags'],
    dialects: ['postgres'],
    orderSensitive: true,
    pg: `WITH ordered AS (
  SELECT event_id, user_id, event_at,
         LAG(event_at) OVER (PARTITION BY user_id ORDER BY event_at, event_id) AS prev_at
  FROM events
  WHERE user_id BETWEEN 1 AND 20
),
flagged AS (
  SELECT *,
         CASE
           WHEN prev_at IS NULL THEN 1
           WHEN extract(epoch FROM (event_at - prev_at)) >= 1800 THEN 1
           ELSE 0
         END AS new_session
  FROM ordered
)
SELECT event_id, user_id, event_at,
       SUM(new_session) OVER (
         PARTITION BY user_id
         ORDER BY event_at, event_id
         ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
       ) AS session_id
FROM flagged
ORDER BY user_id, event_at, event_id;`,
  },
  {
    id: 'sqli-classic-hard-003',
    skill: 'iv-classic-hard',
    difficulty: 4,
    dataset: 'interview',
    title: 'Org chart depth',
    tags: ['recursion'],
    prompt:
      'Recursive CTE: depth 0 for NULL manager_id. Return `emp_id`, `depth`.',
    hints: ['WITH RECURSIVE'],
    dialects: ['postgres'],
    pg: `WITH RECURSIVE tree AS (
  SELECT emp_id, 0 AS depth FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT e.emp_id, t.depth + 1
  FROM employees e
  JOIN tree t ON e.manager_id = t.emp_id
)
SELECT emp_id, depth FROM tree;`,
  },
  {
    id: 'sqli-classic-hard-004',
    skill: 'iv-classic-hard',
    difficulty: 5,
    dataset: 'interview',
    title: 'Point-in-time salary on 2024-06-30',
    tags: ['scd', 'intervals'],
    prompt:
      'Using salary_history, return `emp_id`, `salary` effective on date 2024-06-30 (valid_from <= day AND (valid_to IS NULL OR valid_to >= day)). If multiple overlap, pick the latest valid_from.',
    hints: ['Filter interval then ROW_NUMBER'],
    dialects: ['postgres'],
    pg: `SELECT emp_id, salary
FROM (
  SELECT emp_id, salary,
         ROW_NUMBER() OVER (PARTITION BY emp_id ORDER BY valid_from DESC) AS rn
  FROM salary_history
  WHERE valid_from <= DATE '2024-06-30'
    AND (valid_to IS NULL OR valid_to >= DATE '2024-06-30')
) t
WHERE rn = 1;`,
  },
  {
    id: 'sqli-classic-hard-005',
    skill: 'iv-classic-hard',
    difficulty: 5,
    dataset: 'interview',
    title: 'Market basket pairs',
    tags: ['self-join'],
    prompt:
      'Among sales on the same sold_at for the same customer, count unordered product pairs bought together.\nReturn `product_a`, `product_b`, `pair_count` with product_a < product_b, only pairs with count >= 2.',
    hints: ['Self-join sales'],
    pg: `SELECT s1.product_id AS product_a,
       s2.product_id AS product_b,
       count(*)::bigint AS pair_count
FROM sales s1
JOIN sales s2
  ON s1.customer_id = s2.customer_id
 AND s1.sold_at = s2.sold_at
 AND s1.product_id < s2.product_id
GROUP BY 1, 2
HAVING count(*) >= 2;`,
    ch: `SELECT s1.product_id AS product_a,
       s2.product_id AS product_b,
       count() AS pair_count
FROM sales s1
INNER JOIN sales s2
  ON s1.customer_id = s2.customer_id
 AND s1.sold_at = s2.sold_at
WHERE s1.product_id < s2.product_id
GROUP BY product_a, product_b
HAVING count() >= 2;`,
  },
  {
    id: 'sqli-classic-hard-006',
    skill: 'iv-classic-hard',
    difficulty: 4,
    dataset: 'interview',
    title: 'Missing employee ids in range',
    tags: ['gaps'],
    prompt:
      'Find missing `emp_id` integers between the global min and max emp_id (exclusive of existing ids).\nReturn column `missing_id`.',
    hints: ['generate_series EXCEPT'],
    dialects: ['postgres'],
    pg: `SELECT gs AS missing_id
FROM generate_series(
  (SELECT min(emp_id) FROM employees),
  (SELECT max(emp_id) FROM employees)
) AS gs
EXCEPT
SELECT emp_id FROM employees;`,
  },
  {
    id: 'sqli-classic-hard-007',
    skill: 'iv-classic-hard',
    difficulty: 5,
    dataset: 'interview',
    title: 'Median without percentile functions',
    tags: ['windows'],
    prompt:
      'Compute median of non-null salaries using window functions only (no percentile_cont/median).\nReturn `median_salary`. For even counts use average of the two middle values.',
    mode: 'scalar',
    hints: ['ROW_NUMBER + count'],
    dialects: ['postgres'],
    pg: `WITH ordered AS (
  SELECT salary,
         ROW_NUMBER() OVER (ORDER BY salary) AS rn,
         count(*) OVER () AS n
  FROM employees
  WHERE salary IS NOT NULL
)
SELECT avg(salary) AS median_salary
FROM ordered
WHERE rn IN ((n + 1) / 2, (n + 2) / 2);`,
  },
  {
    id: 'sqli-classic-hard-008',
    skill: 'iv-classic-hard',
    difficulty: 4,
    dataset: 'interview',
    title: 'Histogram of scores',
    tags: ['case', 'aggregation'],
    prompt:
      'Bucket all scores into `bucket` labels: \'0-59\', \'60-69\', \'70-79\', \'80-89\', \'90-100\'. Return `bucket`, `cnt`.',
    hints: ['CASE WHEN'],
    pg: `SELECT
  CASE
    WHEN score < 60 THEN '0-59'
    WHEN score < 70 THEN '60-69'
    WHEN score < 80 THEN '70-79'
    WHEN score < 90 THEN '80-89'
    ELSE '90-100'
  END AS bucket,
  count(*)::bigint AS cnt
FROM scores
GROUP BY 1;`,
    ch: `SELECT
  multiIf(
    score < 60, '0-59',
    score < 70, '60-69',
    score < 80, '70-79',
    score < 90, '80-89',
    '90-100'
  ) AS bucket,
  count() AS cnt
FROM scores
GROUP BY bucket;`,
  },
  {
    id: 'sqli-classic-hard-009',
    skill: 'iv-classic-hard',
    difficulty: 5,
    dataset: 'interview',
    title: 'Overlapping salary history intervals',
    tags: ['intervals'],
    prompt:
      'Return pairs of overlapping salary_history rows for the same emp_id.\nColumns: `emp_id`, `valid_from_a`, `valid_from_b` with valid_from_a < valid_from_b.\nOverlap if ranges intersect (treat NULL valid_to as open-ended).',
    hints: ['Self-join with interval predicates'],
    dialects: ['postgres'],
    pg: `SELECT a.emp_id, a.valid_from AS valid_from_a, b.valid_from AS valid_from_b
FROM salary_history a
JOIN salary_history b
  ON a.emp_id = b.emp_id
 AND a.valid_from < b.valid_from
 AND a.valid_from <= COALESCE(b.valid_to, DATE '9999-12-31')
 AND b.valid_from <= COALESCE(a.valid_to, DATE '9999-12-31');`,
  },
  {
    id: 'sqli-classic-hard-010',
    skill: 'iv-classic-hard',
    difficulty: 4,
    dataset: 'interview',
    title: 'Users with purchase then logout funnel events',
    tags: ['funnels', 'events'],
    prompt:
      'Return distinct `user_id` that have a `purchase` event and a later `logout` event.',
    hints: ['Self-join events or EXISTS'],
    pg: `SELECT DISTINCT p.user_id
FROM events p
JOIN events l
  ON l.user_id = p.user_id
 AND l.event_at > p.event_at
WHERE p.event_name = 'purchase'
  AND l.event_name = 'logout';`,
    ch: `SELECT DISTINCT p.user_id
FROM events p
INNER JOIN events l ON l.user_id = p.user_id
WHERE p.event_name = 'purchase'
  AND l.event_name = 'logout'
  AND l.event_at > p.event_at;`,
  },
];

export const ANALYTICS_CASES = [
  {
    id: 'sqli-analytics-001',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Interview: daily active users',
    tags: ['dau', 'product-analytics'],
    prompt:
      'Interviewer: "How would you compute DAU from sessions?"\n\nReturn `day`, `dau` = distinct users with a session that calendar day (UTC date of started_at).',
    hints: ['date_trunc/toDate + count distinct'],
    pg: `SELECT started_at::date AS day,
       count(DISTINCT user_id)::bigint AS dau
FROM sessions
GROUP BY 1;`,
    ch: `SELECT toDate(started_at) AS day,
       uniqExact(user_id) AS dau
FROM sessions
GROUP BY day;`,
  },
  {
    id: 'sqli-analytics-002',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Interview: MAU',
    tags: ['mau'],
    prompt:
      'Return `month_start`, `mau` = distinct session users per calendar month.',
    hints: ['date_trunc month'],
    dialects: ['postgres'],
    pg: `SELECT date_trunc('month', started_at)::date AS month_start,
       count(DISTINCT user_id)::bigint AS mau
FROM sessions
GROUP BY 1;`,
  },
  {
    id: 'sqli-analytics-003',
    skill: 'iv-analytics-cases',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Interview: signup cohort retention D7',
    tags: ['retention', 'cohorts'],
    prompt:
      'Cohort = signup week (date_trunc week of users.signup_at). Retained if the user has a session with started_at in [signup_at, signup_at + 7 days).\nReturn `cohort_week`, `cohort_size`, `retained_d7`, `retention_rate`.',
    hints: ['Join users to sessions with window'],
    dialects: ['postgres'],
    pg: `WITH base AS (
  SELECT u.user_id,
         date_trunc('week', u.signup_at)::date AS cohort_week,
         u.signup_at,
         EXISTS (
           SELECT 1 FROM sessions s
           WHERE s.user_id = u.user_id
             AND s.started_at >= u.signup_at
             AND s.started_at < u.signup_at + INTERVAL '7 days'
         ) AS retained
  FROM users u
)
SELECT cohort_week,
       count(*)::bigint AS cohort_size,
       count(*) FILTER (WHERE retained)::bigint AS retained_d7,
       count(*) FILTER (WHERE retained)::numeric / count(*) AS retention_rate
FROM base
GROUP BY cohort_week;`,
  },
  {
    id: 'sqli-analytics-004',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Interview: ordered funnel counts',
    tags: ['funnels'],
    prompt:
      'Funnel: session user → any order → completed order. Return one row with `step1_users`, `step2_users`, `step3_users` (distinct users, each step subset of previous).',
    hints: ['Count distinct with nested filters'],
    mode: 'resultset',
    pg: `WITH s AS (SELECT DISTINCT user_id FROM sessions),
o AS (SELECT DISTINCT user_id FROM orders),
c AS (SELECT DISTINCT user_id FROM orders WHERE status = 'completed')
SELECT
  (SELECT count(*) FROM s)::bigint AS step1_users,
  (SELECT count(*) FROM s JOIN o USING (user_id))::bigint AS step2_users,
  (SELECT count(*) FROM s JOIN o USING (user_id) JOIN c USING (user_id))::bigint AS step3_users;`,
    ch: `WITH s AS (SELECT DISTINCT user_id FROM sessions),
o AS (SELECT DISTINCT user_id FROM orders),
c AS (SELECT DISTINCT user_id FROM orders WHERE status = 'completed')
SELECT
  (SELECT count() FROM s) AS step1_users,
  (SELECT count() FROM s INNER JOIN o USING (user_id)) AS step2_users,
  (SELECT count() FROM s INNER JOIN o USING (user_id) INNER JOIN c USING (user_id)) AS step3_users;`,
  },
  {
    id: 'sqli-analytics-005',
    skill: 'iv-analytics-cases',
    difficulty: 4,
    dataset: 'mobile_game',
    title: 'Interview: A/B conversion by variant',
    tags: ['ab-test'],
    prompt:
      'Return `variant`, `assigned_users`, `payers`, `conversion_rate` where payers are assigned installs with at least one purchase. Use `install_id`.',
    hints: ['Join ab_assignments to purchases on install_id'],
    pg: `SELECT a.variant,
       count(DISTINCT a.install_id)::bigint AS assigned_users,
       count(DISTINCT p.install_id)::bigint AS payers,
       count(DISTINCT p.install_id)::numeric / nullif(count(DISTINCT a.install_id), 0) AS conversion_rate
FROM ab_assignments a
LEFT JOIN purchases p ON p.install_id = a.install_id
GROUP BY a.variant;`,
    ch: `SELECT a.variant,
       uniqExact(a.install_id) AS assigned_users,
       uniqExact(p.install_id) AS payers,
       if(assigned_users = 0, NULL, payers / assigned_users) AS conversion_rate
FROM ab_assignments a
LEFT JOIN purchases p ON p.install_id = a.install_id
GROUP BY a.variant;`,
  },
  {
    id: 'sqli-analytics-006',
    skill: 'iv-analytics-cases',
    difficulty: 4,
    dataset: 'mobile_game',
    title: 'Interview: sample ratio mismatch check',
    tags: ['ab-test', 'srm'],
    prompt:
      'Return `variant`, `users`, `share` = users / total assigned installs.',
    hints: ['GROUP BY variant + window or subquery total'],
    pg: `SELECT variant,
       count(*)::bigint AS users,
       count(*)::numeric / sum(count(*)) OVER () AS share
FROM ab_assignments
GROUP BY variant;`,
    ch: `SELECT variant,
       count() AS users,
       users / sum(users) OVER () AS share
FROM ab_assignments
GROUP BY variant;`,
  },
  {
    id: 'sqli-analytics-007',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Interview: ARPU',
    tags: ['arpu'],
    prompt:
      'ARPU = total completed order revenue / distinct users who have any session.\nRevenue = sum(quantity*unit_price) for completed orders.\nReturn `arpu`.',
    mode: 'scalar',
    hints: ['Two scalars'],
    pg: `SELECT (
  SELECT COALESCE(SUM(oi.quantity * oi.unit_price), 0)
  FROM order_items oi
  JOIN orders o ON o.order_id = oi.order_id
  WHERE o.status = 'completed'
) / NULLIF((SELECT count(DISTINCT user_id) FROM sessions), 0) AS arpu;`,
    ch: `SELECT (
  SELECT coalesce(sum(oi.quantity * oi.unit_price), 0)
  FROM order_items oi
  INNER JOIN orders o ON o.order_id = oi.order_id
  WHERE o.status = 'completed'
) / nullIf((SELECT uniqExact(user_id) FROM sessions), 0) AS arpu;`,
  },
  {
    id: 'sqli-analytics-008',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'saas',
    title: 'Interview: logo churn proxy',
    tags: ['churn', 'saas'],
    prompt:
      'Return `churned_accounts` = distinct accounts that have a subscription with status = \'churned\'.',
    mode: 'scalar',
    hints: ['COUNT DISTINCT'],
    pg: `SELECT count(DISTINCT account_id)::bigint AS churned_accounts
FROM subscriptions
WHERE status = 'churned';`,
    ch: `SELECT uniqExact(account_id) AS churned_accounts
FROM subscriptions
WHERE status = 'churned';`,
  },
  {
    id: 'sqli-analytics-009',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Interview: AOV',
    tags: ['aov'],
    prompt:
      'Average order value for completed orders: total line revenue / count of completed orders. Return `aov`.',
    mode: 'scalar',
    hints: ['SUM / COUNT'],
    pg: `SELECT SUM(oi.quantity * oi.unit_price)
       / NULLIF(count(DISTINCT o.order_id), 0) AS aov
FROM orders o
JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'completed';`,
    ch: `SELECT sum(oi.quantity * oi.unit_price)
       / nullIf(uniqExact(o.order_id), 0) AS aov
FROM orders o
INNER JOIN order_items oi ON oi.order_id = o.order_id
WHERE o.status = 'completed';`,
  },
  {
    id: 'sqli-analytics-010',
    skill: 'iv-analytics-cases',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Interview: repeat purchase rate',
    tags: ['retention'],
    prompt:
      'Among users with at least one completed order, what share have 2+ completed orders?\nReturn `repeat_purchase_rate`.',
    mode: 'scalar',
    hints: ['HAVING count >= 2'],
    pg: `WITH buyers AS (
  SELECT user_id, count(*) AS completed_orders
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
)
SELECT count(*) FILTER (WHERE completed_orders >= 2)::numeric
       / NULLIF(count(*), 0) AS repeat_purchase_rate
FROM buyers;`,
    ch: `WITH buyers AS (
  SELECT user_id, count() AS completed_orders
  FROM orders
  WHERE status = 'completed'
  GROUP BY user_id
)
SELECT countIf(completed_orders >= 2) / nullIf(count(), 0) AS repeat_purchase_rate
FROM buyers;`,
  },
  {
    id: 'sqli-analytics-011',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'saas',
    title: 'Interview: MRR snapshot',
    tags: ['mrr'],
    prompt:
      'Return `mrr` = sum of `mrr` for subscriptions with status = \'active\'.',
    mode: 'scalar',
    hints: ['SUM'],
    pg: `SELECT COALESCE(SUM(mrr), 0) AS mrr
FROM subscriptions
WHERE status = 'active';`,
    ch: `SELECT coalesce(sum(mrr), 0) AS mrr
FROM subscriptions
WHERE status = 'active';`,
  },
  {
    id: 'sqli-analytics-012',
    skill: 'iv-analytics-cases',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Interview: stickiness DAU/MAU for a month',
    tags: ['stickiness'],
    prompt:
      'For calendar month 2025-01 (UTC), return `stickiness` = (average daily DAU in that month) / (MAU in that month).',
    mode: 'scalar',
    hints: ['Daily distinct then average / monthly distinct'],
    dialects: ['postgres'],
    pg: `WITH month_sessions AS (
  SELECT *
  FROM sessions
  WHERE started_at >= TIMESTAMP '2025-01-01'
    AND started_at < TIMESTAMP '2025-02-01'
),
daily AS (
  SELECT started_at::date AS day, count(DISTINCT user_id) AS dau
  FROM month_sessions
  GROUP BY 1
)
SELECT (SELECT avg(dau) FROM daily)
     / NULLIF((SELECT count(DISTINCT user_id) FROM month_sessions), 0) AS stickiness;`,
  },
  {
    id: 'sqli-analytics-013',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Interview: conversion session to order',
    tags: ['conversion'],
    prompt:
      'Return `session_to_order_rate` = distinct users with an order / distinct users with a session.',
    mode: 'scalar',
    hints: ['Two distinct counts'],
    pg: `SELECT (SELECT count(DISTINCT user_id) FROM orders)::numeric
       / NULLIF((SELECT count(DISTINCT user_id) FROM sessions), 0) AS session_to_order_rate;`,
    ch: `SELECT (SELECT uniqExact(user_id) FROM orders)
       / nullIf((SELECT uniqExact(user_id) FROM sessions), 0) AS session_to_order_rate;`,
  },
  {
    id: 'sqli-analytics-014',
    skill: 'iv-analytics-cases',
    difficulty: 3,
    dataset: 'mobile_game',
    title: 'Interview: revenue per install',
    tags: ['monetization'],
    prompt:
      'Return `revenue_per_install` = sum(purchases.amount_usd) / count(installs).',
    mode: 'scalar',
    hints: ['SUM / COUNT'],
    pg: `SELECT (SELECT COALESCE(SUM(amount_usd), 0) FROM purchases)
       / NULLIF((SELECT count(*) FROM installs), 0) AS revenue_per_install;`,
    ch: `SELECT (SELECT coalesce(sum(amount_usd), 0) FROM purchases)
       / nullIf((SELECT count() FROM installs), 0) AS revenue_per_install;`,
  },
  {
    id: 'sqli-analytics-015',
    skill: 'iv-analytics-cases',
    difficulty: 4,
    dataset: 'saas',
    title: 'Interview: paid invoice rate',
    tags: ['saas'],
    prompt:
      'Return `paid_invoice_rate` = count of paid invoices / count of all invoices.',
    mode: 'scalar',
    hints: ['FILTER or sumIf'],
    pg: `SELECT count(*) FILTER (WHERE status = 'paid')::numeric
       / NULLIF(count(*), 0) AS paid_invoice_rate
FROM invoices;`,
    ch: `SELECT countIf(status = 'paid') / nullIf(count(), 0) AS paid_invoice_rate
FROM invoices;`,
  },
];
