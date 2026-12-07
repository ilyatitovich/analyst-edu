-- Classic interview / HR ClickHouse schema (database selected by loader).

DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS follows;
DROP TABLE IF EXISTS scores;
DROP TABLE IF EXISTS sales;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS transactions;
DROP TABLE IF EXISTS logins;
DROP TABLE IF EXISTS salary_history;
DROP TABLE IF EXISTS employees;
DROP TABLE IF EXISTS departments;

CREATE TABLE departments
(
  dept_id Int64,
  dept_name String
)
ENGINE = MergeTree
ORDER BY dept_id;

CREATE TABLE employees
(
  emp_id Int64,
  name String,
  dept_id Nullable(Int64),
  manager_id Nullable(Int64),
  salary Nullable(Decimal(12, 2)),
  hire_date Date
)
ENGINE = MergeTree
ORDER BY emp_id;

CREATE TABLE salary_history
(
  emp_id Int64,
  salary Decimal(12, 2),
  valid_from Date,
  valid_to Nullable(Date)
)
ENGINE = MergeTree
ORDER BY (emp_id, valid_from);

CREATE TABLE logins
(
  login_id Int64,
  emp_id Int64,
  login_date Date
)
ENGINE = MergeTree
ORDER BY (emp_id, login_date, login_id);

CREATE TABLE transactions
(
  txn_id Int64,
  emp_id Int64,
  amount Decimal(12, 2),
  txn_date Date
)
ENGINE = MergeTree
ORDER BY (txn_date, txn_id);

CREATE TABLE customers
(
  customer_id Int64,
  name String,
  country FixedString(2)
)
ENGINE = MergeTree
ORDER BY customer_id;

CREATE TABLE products
(
  product_id Int64,
  name String,
  category LowCardinality(String),
  price Decimal(10, 2)
)
ENGINE = MergeTree
ORDER BY product_id;

CREATE TABLE sales
(
  sale_id Int64,
  customer_id Int64,
  product_id Int64,
  quantity Int32,
  sold_at Date
)
ENGINE = MergeTree
ORDER BY (sold_at, sale_id);

CREATE TABLE scores
(
  student_id Int64,
  subject LowCardinality(String),
  score Int32
)
ENGINE = MergeTree
ORDER BY (student_id, subject);

CREATE TABLE follows
(
  follower_id Int64,
  followee_id Int64
)
ENGINE = MergeTree
ORDER BY (follower_id, followee_id);

CREATE TABLE events
(
  event_id Int64,
  user_id Int64,
  event_name LowCardinality(String),
  event_at DateTime64(3, 'UTC')
)
ENGINE = MergeTree
ORDER BY (user_id, event_at, event_id);
