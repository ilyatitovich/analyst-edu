-- Classic interview / HR schema (search_path / database set by loader).

DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS follows CASCADE;
DROP TABLE IF EXISTS scores CASCADE;
DROP TABLE IF EXISTS sales CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS customers CASCADE;
DROP TABLE IF EXISTS transactions CASCADE;
DROP TABLE IF EXISTS logins CASCADE;
DROP TABLE IF EXISTS salary_history CASCADE;
DROP TABLE IF EXISTS employees CASCADE;
DROP TABLE IF EXISTS departments CASCADE;

CREATE TABLE departments (
  dept_id BIGINT PRIMARY KEY,
  dept_name TEXT NOT NULL
);

CREATE TABLE employees (
  emp_id BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  dept_id BIGINT REFERENCES departments (dept_id),
  manager_id BIGINT,
  salary NUMERIC(12, 2),
  hire_date DATE NOT NULL
);

CREATE TABLE salary_history (
  emp_id BIGINT NOT NULL REFERENCES employees (emp_id),
  salary NUMERIC(12, 2) NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE,
  PRIMARY KEY (emp_id, valid_from)
);

CREATE TABLE logins (
  login_id BIGINT PRIMARY KEY,
  emp_id BIGINT NOT NULL REFERENCES employees (emp_id),
  login_date DATE NOT NULL
);

CREATE TABLE transactions (
  txn_id BIGINT PRIMARY KEY,
  emp_id BIGINT NOT NULL REFERENCES employees (emp_id),
  amount NUMERIC(12, 2) NOT NULL,
  txn_date DATE NOT NULL
);

CREATE TABLE customers (
  customer_id BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  country CHAR(2) NOT NULL
);

CREATE TABLE products (
  product_id BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL
);

CREATE TABLE sales (
  sale_id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL REFERENCES customers (customer_id),
  product_id BIGINT NOT NULL REFERENCES products (product_id),
  quantity INT NOT NULL,
  sold_at DATE NOT NULL
);

CREATE TABLE scores (
  student_id BIGINT NOT NULL,
  subject TEXT NOT NULL,
  score INT NOT NULL,
  PRIMARY KEY (student_id, subject)
);

CREATE TABLE follows (
  follower_id BIGINT NOT NULL,
  followee_id BIGINT NOT NULL,
  PRIMARY KEY (follower_id, followee_id)
);

CREATE TABLE events (
  event_id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  event_name TEXT NOT NULL,
  event_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX employees_dept_id_idx ON employees (dept_id);
CREATE INDEX employees_manager_id_idx ON employees (manager_id);
CREATE INDEX logins_emp_id_date_idx ON logins (emp_id, login_date);
CREATE INDEX sales_customer_id_idx ON sales (customer_id);
CREATE INDEX sales_sold_at_idx ON sales (sold_at);
CREATE INDEX events_user_id_at_idx ON events (user_id, event_at);
