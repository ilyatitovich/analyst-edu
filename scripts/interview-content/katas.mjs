/** Learn-gap katas + classic/analytics interview query tasks. */

export const LEARN_GAP_THEORY = {
  'strings-patterns': `# Strings and patterns

Filter and transform text with \`LIKE\` / \`ILIKE\`, regex, and string functions.

\`\`\`sql
SELECT *
FROM users
WHERE email ILIKE '%@gmail.com';
\`\`\`

## Patterns

- \`%\` any sequence, \`_\` one character
- Postgres: \`~\` / \`~*\` regex; ClickHouse: \`match\`, \`like\`
- \`concat\`, \`||\`, \`lower\`/\`upper\`, \`trim\`, \`substring\`/\`substr\`
`,
  'set-operations': `# Set operations

Combine query results vertically:

\`\`\`sql
SELECT user_id FROM sessions
UNION
SELECT user_id FROM orders;
\`\`\`

- \`UNION\` distinct, \`UNION ALL\` keep duplicates
- \`INTERSECT\` rows in both
- \`EXCEPT\` rows in the first not in the second
- Column counts and types must match
`,
};

export const LEARN_GAP_KATAS = [
  // strings-patterns
  {
    id: 'sql-strings-patterns-001',
    skill: 'strings-patterns',
    difficulty: 1,
    dataset: 'ecommerce',
    title: 'Gmail users',
    prompt:
      'Return `user_id` and `email` for users whose email ends with `@gmail.com` (case-insensitive).\n\nColumns: `user_id`, `email`.',
    hints: ['Use ILIKE in Postgres; lower(email) LIKE in both'],
    theoryRefs: ['strings-patterns/like'],
    pg: `SELECT user_id, email
FROM users
WHERE email ILIKE '%@gmail.com';`,
    ch: `SELECT user_id, email
FROM users
WHERE lower(email) LIKE '%@gmail.com';`,
  },
  {
    id: 'sql-strings-patterns-002',
    skill: 'strings-patterns',
    difficulty: 1,
    dataset: 'ecommerce',
    title: 'Uppercase categories',
    prompt:
      'List distinct item categories in uppercase as `category_upper`, ordered alphabetically.',
    hints: ['upper(category)'],
    theoryRefs: ['strings-patterns/case'],
    orderSensitive: true,
    pg: `SELECT DISTINCT upper(category) AS category_upper
FROM items
ORDER BY category_upper;`,
    ch: `SELECT DISTINCT upper(category) AS category_upper
FROM items
ORDER BY category_upper;`,
  },
  {
    id: 'sql-strings-patterns-003',
    skill: 'strings-patterns',
    difficulty: 2,
    dataset: 'ecommerce',
    title: 'Email domain',
    prompt:
      'For users with `user_id <= 100`, return `user_id` and `email_domain` (the part after `@`).',
    hints: ['split_part in Postgres; splitByChar in ClickHouse'],
    theoryRefs: ['strings-patterns/split'],
    pg: `SELECT user_id, split_part(email, '@', 2) AS email_domain
FROM users
WHERE user_id <= 100;`,
    ch: `SELECT user_id, splitByChar('@', email)[2] AS email_domain
FROM users
WHERE user_id <= 100;`,
  },
  {
    id: 'sql-strings-patterns-004',
    skill: 'strings-patterns',
    difficulty: 2,
    dataset: 'ecommerce',
    title: 'Items with phone in name',
    prompt:
      'Return `item_id`, `name` for items whose name contains `phone` (case-insensitive).',
    hints: ['ILIKE or position(lower(name), \'phone\')'],
    theoryRefs: ['strings-patterns/like'],
    pg: `SELECT item_id, name
FROM items
WHERE name ILIKE '%phone%';`,
    ch: `SELECT item_id, name
FROM items
WHERE positionCaseInsensitive(name, 'phone') > 0;`,
  },
  {
    id: 'sql-strings-patterns-005',
    skill: 'strings-patterns',
    difficulty: 2,
    dataset: 'ecommerce',
    title: 'Trimmed landing pages',
    prompt:
      'From sessions with a non-null landing_page, return distinct `landing_page` values after trimming whitespace.',
    hints: ['trim(landing_page)'],
    theoryRefs: ['strings-patterns/trim'],
    pg: `SELECT DISTINCT trim(landing_page) AS landing_page
FROM sessions
WHERE landing_page IS NOT NULL;`,
    ch: `SELECT DISTINCT trim(landing_page) AS landing_page
FROM sessions
WHERE landing_page IS NOT NULL;`,
  },
  {
    id: 'sql-strings-patterns-006',
    skill: 'strings-patterns',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Label items',
    prompt:
      'Return `item_id` and `label` as `name (category)` using concatenation.',
    hints: ['name || \' (\' || category || \')\' or concat()'],
    theoryRefs: ['strings-patterns/concat'],
    pg: `SELECT item_id, name || ' (' || category || ')' AS label
FROM items;`,
    ch: `SELECT item_id, concat(name, ' (', category, ')') AS label
FROM items;`,
  },
  {
    id: 'sql-strings-patterns-007',
    skill: 'strings-patterns',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Emails matching pattern',
    prompt:
      'Return users whose email matches the regex `^[a-z0-9._%+-]+@analyst\\.edu$` (lowercase local part).\n\nColumns: `user_id`, `email`.',
    hints: ['~ in Postgres; match in ClickHouse'],
    theoryRefs: ['strings-patterns/regex'],
    dialects: ['postgres'],
    pg: `SELECT user_id, email
FROM users
WHERE email ~ '^[a-z0-9._%+-]+@analyst\\.edu$';`,
  },
  {
    id: 'sql-strings-patterns-008',
    skill: 'strings-patterns',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Country from email TLD guess',
    prompt:
      'For users with `user_id <= 100`, return `user_id`, `email`, and `tld` = the substring after the last dot in the email domain (after `@`).',
    hints: ['split domain then reverse/split on dots'],
    theoryRefs: ['strings-patterns/split'],
    pg: `SELECT
  user_id,
  email,
  reverse(split_part(reverse(split_part(email, '@', 2)), '.', 1)) AS tld
FROM users
WHERE user_id <= 100;`,
    ch: `SELECT
  user_id,
  email,
  arrayElement(splitByChar('.', splitByChar('@', email)[2]), -1) AS tld
FROM users
WHERE user_id <= 100;`,
  },

  // set-operations
  {
    id: 'sql-set-operations-001',
    skill: 'set-operations',
    difficulty: 1,
    dataset: 'ecommerce',
    title: 'Users who ordered or had a session',
    prompt:
      'Return how many distinct `user_id` values appear in `orders` or `sessions` (or both) as `user_count`.',
    hints: ['UNION of two projections, then count'],
    theoryRefs: ['set-operations/union'],
    mode: 'scalar',
    pg: `SELECT count(*)::bigint AS user_count
FROM (
  SELECT user_id FROM orders
  UNION
  SELECT user_id FROM sessions
) t;`,
    ch: `SELECT uniqExact(user_id) AS user_count
FROM (
  SELECT user_id FROM orders
  UNION DISTINCT
  SELECT user_id FROM sessions
);`,
  },
  {
    id: 'sql-set-operations-002',
    skill: 'set-operations',
    difficulty: 2,
    dataset: 'ecommerce',
    title: 'Users who ordered and had a session',
    prompt:
      'Return `user_count` = number of distinct `user_id` present in both `orders` and `sessions`.',
    hints: ['INTERSECT then count'],
    theoryRefs: ['set-operations/intersect'],
    dialects: ['postgres'],
    mode: 'scalar',
    pg: `SELECT count(*)::bigint AS user_count
FROM (
  SELECT user_id FROM orders
  INTERSECT
  SELECT user_id FROM sessions
) t;`,
  },
  {
    id: 'sql-set-operations-003',
    skill: 'set-operations',
    difficulty: 2,
    dataset: 'ecommerce',
    title: 'Session users who never ordered',
    prompt:
      'Return distinct `user_id` from `sessions` that do not appear in `orders`.',
    hints: ['EXCEPT'],
    theoryRefs: ['set-operations/except'],
    dialects: ['postgres'],
    pg: `SELECT user_id FROM sessions
EXCEPT
SELECT user_id FROM orders;`,
  },
  {
    id: 'sql-set-operations-004',
    skill: 'set-operations',
    difficulty: 2,
    dataset: 'ecommerce',
    title: 'Statuses with UNION ALL awareness',
    prompt:
      'Build `completed` and `cancelled` status lists with UNION ALL, then return `status`, `row_count` grouped from that combined set (so duplicates from UNION ALL are counted).',
    hints: ['Two filtered SELECTs UNION ALL, then GROUP BY'],
    theoryRefs: ['set-operations/union-all'],
    pg: `SELECT status, count(*)::bigint AS row_count
FROM (
  SELECT status FROM orders WHERE status = 'completed'
  UNION ALL
  SELECT status FROM orders WHERE status = 'cancelled'
) t
GROUP BY status;`,
    ch: `SELECT status, count() AS row_count
FROM (
  SELECT status FROM orders WHERE status = 'completed'
  UNION ALL
  SELECT status FROM orders WHERE status = 'cancelled'
)
GROUP BY status;`,
  },
  {
    id: 'sql-set-operations-005',
    skill: 'set-operations',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Symmetric difference of buyers and visitors',
    prompt:
      'Return distinct `user_id` that appear in `orders` or `sessions` but not both (symmetric difference).',
    hints: ['(A EXCEPT B) UNION (B EXCEPT A)'],
    theoryRefs: ['set-operations/except'],
    dialects: ['postgres'],
    pg: `(SELECT user_id FROM orders
 EXCEPT
 SELECT user_id FROM sessions)
UNION
(SELECT user_id FROM sessions
 EXCEPT
 SELECT user_id FROM orders);`,
  },
  {
    id: 'sql-set-operations-006',
    skill: 'set-operations',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Countries from users vs acquisition',
    prompt:
      'Using set ops, return distinct `country` values from `users` that are also used by at least one user with acquisition_channel = \'paid\'.\nActually: return countries that appear among paid users.\n\nColumn: `country`.',
    hints: ['INTERSECT paid countries with all countries — or simply filter paid'],
    theoryRefs: ['set-operations/intersect'],
    dialects: ['postgres'],
    pg: `SELECT country FROM users
INTERSECT
SELECT country FROM users WHERE acquisition_channel = 'paid';`,
  },
  {
    id: 'sql-set-operations-007',
    skill: 'set-operations',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Item ids sold vs catalog',
    prompt:
      'Return `item_id` values that exist in `items` but never appear in `order_items`.',
    hints: ['EXCEPT'],
    theoryRefs: ['set-operations/except'],
    dialects: ['postgres'],
    pg: `SELECT item_id FROM items
EXCEPT
SELECT item_id FROM order_items;`,
  },
  {
    id: 'sql-set-operations-008',
    skill: 'set-operations',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Combine channel lists',
    prompt:
      'Return distinct acquisition channels from users in country `US` UNION those from country `GB` as column `acquisition_channel`.',
    hints: ['UNION'],
    theoryRefs: ['set-operations/union'],
    pg: `SELECT acquisition_channel FROM users WHERE country = 'US'
UNION
SELECT acquisition_channel FROM users WHERE country = 'GB';`,
    ch: `SELECT acquisition_channel FROM users WHERE country = 'US'
UNION DISTINCT
SELECT acquisition_channel FROM users WHERE country = 'GB';`,
  },

  // extras in existing skills
  {
    id: 'sql-group-by-009',
    skill: 'group-by',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Median item price',
    prompt:
      'Return a single column `median_price` = the median of `items.price`.',
    hints: ['percentile_cont in Postgres; median/quantileExact in ClickHouse'],
    theoryRefs: ['group-by/percentiles'],
    mode: 'scalar',
    pg: `SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY price)::numeric AS median_price
FROM items;`,
    ch: `SELECT median(price) AS median_price
FROM items;`,
  },
  {
    id: 'sql-group-by-010',
    skill: 'group-by',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'P90 order item unit price',
    prompt:
      'Return `p90_unit_price` = the 90th percentile of `order_items.unit_price`.',
    hints: ['percentile_cont(0.9)'],
    theoryRefs: ['group-by/percentiles'],
    mode: 'scalar',
    pg: `SELECT percentile_cont(0.9) WITHIN GROUP (ORDER BY unit_price)::numeric AS p90_unit_price
FROM order_items;`,
    ch: `SELECT quantileExact(0.9)(unit_price) AS p90_unit_price
FROM order_items;`,
  },
  {
    id: 'sql-case-conditional-009',
    skill: 'case-conditional',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Pivot orders by status',
    prompt:
      'Return one row with columns `completed_orders`, `cancelled_orders`, `other_orders` counting orders in those buckets (`other` = not completed/cancelled).',
    hints: ['SUM(CASE WHEN … THEN 1 ELSE 0 END)'],
    theoryRefs: ['case-conditional/pivot'],
    mode: 'resultset',
    pg: `SELECT
  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END)::bigint AS completed_orders,
  SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END)::bigint AS cancelled_orders,
  SUM(CASE WHEN status NOT IN ('completed', 'cancelled') THEN 1 ELSE 0 END)::bigint AS other_orders
FROM orders;`,
    ch: `SELECT
  sumIf(1, status = 'completed') AS completed_orders,
  sumIf(1, status = 'cancelled') AS cancelled_orders,
  sumIf(1, status NOT IN ('completed', 'cancelled')) AS other_orders
FROM orders;`,
  },
  {
    id: 'sql-case-conditional-010',
    skill: 'case-conditional',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Revenue pivot by category bucket',
    prompt:
      'Using completed orders only, return one row with `electronics_revenue` and `other_revenue` as the sum of quantity*unit_price for items in category electronics vs not.',
    hints: ['Join order_items to items; conditional SUM'],
    theoryRefs: ['case-conditional/pivot'],
    pg: `SELECT
  SUM(CASE WHEN i.category = 'electronics' THEN oi.quantity * oi.unit_price ELSE 0 END) AS electronics_revenue,
  SUM(CASE WHEN i.category <> 'electronics' THEN oi.quantity * oi.unit_price ELSE 0 END) AS other_revenue
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
JOIN items i ON i.item_id = oi.item_id
WHERE o.status = 'completed';`,
    ch: `SELECT
  sumIf(oi.quantity * oi.unit_price, i.category = 'electronics') AS electronics_revenue,
  sumIf(oi.quantity * oi.unit_price, i.category != 'electronics') AS other_revenue
FROM order_items oi
INNER JOIN orders o ON o.order_id = oi.order_id
INNER JOIN items i ON i.item_id = oi.item_id
WHERE o.status = 'completed';`,
  },
  {
    id: 'sql-window-ranking-009',
    skill: 'window-ranking',
    difficulty: 3,
    dataset: 'ecommerce',
    title: 'Second most expensive item',
    prompt:
      'Using dense rank by price descending, return `item_id`, `name`, `price` for items with dense rank = 2. If ties share rank 2, return all of them.',
    hints: ['DENSE_RANK() OVER (ORDER BY price DESC)'],
    theoryRefs: ['window-ranking/dense-rank'],
    pg: `SELECT item_id, name, price
FROM (
  SELECT item_id, name, price,
         DENSE_RANK() OVER (ORDER BY price DESC) AS dr
  FROM items
) t
WHERE dr = 2;`,
    ch: `SELECT item_id, name, price
FROM (
  SELECT item_id, name, price,
         dense_rank() OVER (ORDER BY price DESC) AS dr
  FROM items
) t
WHERE dr = 2;`,
  },
  {
    id: 'sql-window-ranking-010',
    skill: 'window-ranking',
    difficulty: 4,
    dataset: 'ecommerce',
    title: 'Nth highest price per category (n=3)',
    prompt:
      'For each category, return items with `price_rank` = 3 using RANK() by price DESC within category.\n\nColumns: `category`, `item_id`, `price`, `price_rank`.',
    hints: ['RANK() OVER (PARTITION BY category ORDER BY price DESC)'],
    theoryRefs: ['window-ranking/rank'],
    pg: `SELECT category, item_id, price, price_rank
FROM (
  SELECT category, item_id, price,
         RANK() OVER (PARTITION BY category ORDER BY price DESC) AS price_rank
  FROM items
) t
WHERE price_rank = 3;`,
    ch: `SELECT category, item_id, price, price_rank
FROM (
  SELECT category, item_id, price,
         rank() OVER (PARTITION BY category ORDER BY price DESC) AS price_rank
  FROM items
) t
WHERE price_rank = 3;`,
  },
  {
    id: 'sql-ctes-009',
    skill: 'ctes',
    difficulty: 4,
    dataset: 'interview',
    title: 'Employee depth from CEO',
    prompt:
      'Using a recursive CTE on `employees`, compute each employee\'s `depth` where employees with `manager_id IS NULL` have depth 0.\n\nReturn `emp_id`, `name`, `depth`.',
    hints: ['WITH RECURSIVE … UNION ALL'],
    theoryRefs: ['ctes/recursive'],
    tags: ['recursion'],
    dialects: ['postgres'],
    hiddenVariants: ['interview_v2'],
    pg: `WITH RECURSIVE tree AS (
  SELECT emp_id, name, manager_id, 0 AS depth
  FROM employees
  WHERE manager_id IS NULL
  UNION ALL
  SELECT e.emp_id, e.name, e.manager_id, t.depth + 1
  FROM employees e
  JOIN tree t ON e.manager_id = t.emp_id
)
SELECT emp_id, name, depth
FROM tree;`,
  },
  {
    id: 'sql-ctes-010',
    skill: 'ctes',
    difficulty: 5,
    dataset: 'interview',
    title: 'Manager chain length',
    prompt:
      'For each employee, return `emp_id` and `chain_length` = number of managers above them (0 for top-level). Use recursion.',
    hints: ['Recursive walk up via manager_id'],
    theoryRefs: ['ctes/recursive'],
    tags: ['recursion'],
    dialects: ['postgres'],
    hiddenVariants: ['interview_v2'],
    pg: `WITH RECURSIVE chain AS (
  SELECT emp_id, manager_id, 0 AS chain_length
  FROM employees
  UNION ALL
  SELECT c.emp_id, e.manager_id, c.chain_length + 1
  FROM chain c
  JOIN employees e ON e.emp_id = c.manager_id
  WHERE c.manager_id IS NOT NULL
)
SELECT emp_id, max(chain_length) AS chain_length
FROM chain
GROUP BY emp_id;`,
  },
];

export const CLASSIC_EASY = [
  {
    id: 'sqli-classic-easy-001',
    skill: 'iv-classic-easy',
    difficulty: 1,
    dataset: 'interview',
    title: 'Find duplicate employee names',
    tags: ['duplicates', 'aggregation'],
    prompt:
      'Return names that appear more than once in `employees`, with `name` and `name_count`.',
    hints: ['GROUP BY name HAVING count(*) > 1'],
    pg: `SELECT name, count(*)::bigint AS name_count
FROM employees
GROUP BY name
HAVING count(*) > 1;`,
    ch: `SELECT name, count() AS name_count
FROM employees
GROUP BY name
HAVING count() > 1;`,
  },
  {
    id: 'sqli-classic-easy-002',
    skill: 'iv-classic-easy',
    difficulty: 2,
    dataset: 'interview',
    title: 'Employees earning more than their manager',
    tags: ['self-join', 'joins'],
    prompt:
      'Return `emp_id`, `name`, `salary` for employees whose salary is strictly greater than their manager\'s salary. Ignore employees without a manager or with NULL salaries.',
    hints: ['Self-join employees'],
    pg: `SELECT e.emp_id, e.name, e.salary
FROM employees e
JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary IS NOT NULL
  AND m.salary IS NOT NULL
  AND e.salary > m.salary;`,
    ch: `SELECT e.emp_id, e.name, e.salary
FROM employees e
INNER JOIN employees m ON e.manager_id = m.emp_id
WHERE e.salary IS NOT NULL
  AND m.salary IS NOT NULL
  AND e.salary > m.salary;`,
  },
  {
    id: 'sqli-classic-easy-003',
    skill: 'iv-classic-easy',
    difficulty: 2,
    dataset: 'interview',
    title: 'Customers who never purchased',
    tags: ['anti-join'],
    prompt:
      'Return `customer_id`, `name` for customers with no rows in `sales`.',
    hints: ['LEFT JOIN … WHERE sales.sale_id IS NULL'],
    pg: `SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN sales s ON s.customer_id = c.customer_id
WHERE s.sale_id IS NULL;`,
    ch: `SELECT c.customer_id, c.name
FROM customers c
LEFT JOIN sales s ON s.customer_id = c.customer_id
WHERE s.sale_id IS NULL;`,
  },
  {
    id: 'sqli-classic-easy-004',
    skill: 'iv-classic-easy',
    difficulty: 2,
    dataset: 'interview',
    title: 'Second highest salary',
    tags: ['windows', 'subqueries'],
    prompt:
      'Return a single column `second_highest_salary` — the second highest distinct salary among employees. If it does not exist, return NULL (one row).',
    hints: ['DENSE_RANK or offset distinct salaries'],
    mode: 'scalar',
    pg: `SELECT (
  SELECT salary
  FROM (
    SELECT DISTINCT salary
    FROM employees
    WHERE salary IS NOT NULL
    ORDER BY salary DESC
    OFFSET 1 LIMIT 1
  ) t
) AS second_highest_salary;`,
    ch: `SELECT
  if(length(groupArray(salary)) >= 2, arrayElement(groupArray(salary), 2), NULL) AS second_highest_salary
FROM (
  SELECT salary
  FROM employees
  WHERE salary IS NOT NULL
  GROUP BY salary
  ORDER BY salary DESC
  LIMIT 2
);`,
  },
  {
    id: 'sqli-classic-easy-005',
    skill: 'iv-classic-easy',
    difficulty: 2,
    dataset: 'interview',
    title: 'Departments without employees',
    tags: ['anti-join'],
    prompt: 'Return `dept_id`, `dept_name` for departments with no employees.',
    hints: ['LEFT JOIN employees'],
    pg: `SELECT d.dept_id, d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;`,
    ch: `SELECT d.dept_id, d.dept_name
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
WHERE e.emp_id IS NULL;`,
  },
  {
    id: 'sqli-classic-easy-006',
    skill: 'iv-classic-easy',
    difficulty: 1,
    dataset: 'interview',
    title: 'Highest salary overall',
    tags: ['aggregation'],
    prompt: 'Return `max_salary` — the maximum non-null employee salary.',
    mode: 'scalar',
    hints: ['MAX(salary)'],
    pg: `SELECT max(salary) AS max_salary FROM employees;`,
    ch: `SELECT max(salary) AS max_salary FROM employees;`,
  },
  {
    id: 'sqli-classic-easy-007',
    skill: 'iv-classic-easy',
    difficulty: 2,
    dataset: 'interview',
    title: 'Employees per department',
    tags: ['aggregation', 'joins'],
    prompt:
      'Return `dept_name` and `employee_count` for every department (including zeros).',
    hints: ['LEFT JOIN + GROUP BY'],
    pg: `SELECT d.dept_name, count(e.emp_id)::bigint AS employee_count
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name;`,
    ch: `SELECT d.dept_name, count(e.emp_id) AS employee_count
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.dept_id
GROUP BY d.dept_id, d.dept_name;`,
  },
  {
    id: 'sqli-classic-easy-008',
    skill: 'iv-classic-easy',
    difficulty: 2,
    dataset: 'interview',
    title: 'Products never sold',
    tags: ['anti-join'],
    prompt: 'Return `product_id`, `name` for products with no sales.',
    hints: ['LEFT JOIN sales'],
    pg: `SELECT p.product_id, p.name
FROM products p
LEFT JOIN sales s ON s.product_id = p.product_id
WHERE s.sale_id IS NULL;`,
    ch: `SELECT p.product_id, p.name
FROM products p
LEFT JOIN sales s ON s.product_id = p.product_id
WHERE s.sale_id IS NULL;`,
  },
  {
    id: 'sqli-classic-easy-009',
    skill: 'iv-classic-easy',
    difficulty: 1,
    dataset: 'interview',
    title: 'Top-level managers',
    tags: ['nulls'],
    prompt: 'Return `emp_id`, `name` for employees with `manager_id IS NULL`.',
    hints: ['IS NULL'],
    pg: `SELECT emp_id, name FROM employees WHERE manager_id IS NULL;`,
    ch: `SELECT emp_id, name FROM employees WHERE manager_id IS NULL;`,
  },
  {
    id: 'sqli-classic-easy-010',
    skill: 'iv-classic-easy',
    difficulty: 2,
    dataset: 'interview',
    title: 'Duplicate login days per employee',
    tags: ['duplicates'],
    prompt:
      'Find `(emp_id, login_date)` pairs that appear more than once in `logins`. Return `emp_id`, `login_date`, `cnt`.',
    hints: ['GROUP BY HAVING'],
    pg: `SELECT emp_id, login_date, count(*)::bigint AS cnt
FROM logins
GROUP BY emp_id, login_date
HAVING count(*) > 1;`,
    ch: `SELECT emp_id, login_date, count() AS cnt
FROM logins
GROUP BY emp_id, login_date
HAVING count() > 1;`,
  },
];
