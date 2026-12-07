-- Classic interview / HR schema (database selected by loader).

SET FOREIGN_KEY_CHECKS = 0;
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
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE departments (
  dept_id BIGINT PRIMARY KEY,
  dept_name VARCHAR(256) NOT NULL
);

CREATE TABLE employees (
  emp_id BIGINT PRIMARY KEY,
  name VARCHAR(256) NOT NULL,
  dept_id BIGINT,
  manager_id BIGINT,
  salary DECIMAL(12, 2),
  hire_date DATE NOT NULL,
  CONSTRAINT employees_dept_id_fk FOREIGN KEY (dept_id) REFERENCES departments (dept_id)
);

CREATE TABLE salary_history (
  emp_id BIGINT NOT NULL,
  salary DECIMAL(12, 2) NOT NULL,
  valid_from DATE NOT NULL,
  valid_to DATE,
  PRIMARY KEY (emp_id, valid_from),
  CONSTRAINT salary_history_emp_id_fk FOREIGN KEY (emp_id) REFERENCES employees (emp_id)
);

CREATE TABLE logins (
  login_id BIGINT PRIMARY KEY,
  emp_id BIGINT NOT NULL,
  login_date DATE NOT NULL,
  CONSTRAINT logins_emp_id_fk FOREIGN KEY (emp_id) REFERENCES employees (emp_id)
);

CREATE TABLE transactions (
  txn_id BIGINT PRIMARY KEY,
  emp_id BIGINT NOT NULL,
  amount DECIMAL(12, 2) NOT NULL,
  txn_date DATE NOT NULL,
  CONSTRAINT transactions_emp_id_fk FOREIGN KEY (emp_id) REFERENCES employees (emp_id)
);

CREATE TABLE customers (
  customer_id BIGINT PRIMARY KEY,
  name VARCHAR(256) NOT NULL,
  country CHAR(2) NOT NULL
);

CREATE TABLE products (
  product_id BIGINT PRIMARY KEY,
  name VARCHAR(256) NOT NULL,
  category VARCHAR(128) NOT NULL,
  price DECIMAL(10, 2) NOT NULL
);

CREATE TABLE sales (
  sale_id BIGINT PRIMARY KEY,
  customer_id BIGINT NOT NULL,
  product_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  sold_at DATE NOT NULL,
  CONSTRAINT sales_customer_id_fk FOREIGN KEY (customer_id) REFERENCES customers (customer_id),
  CONSTRAINT sales_product_id_fk FOREIGN KEY (product_id) REFERENCES products (product_id)
);

CREATE TABLE scores (
  student_id BIGINT NOT NULL,
  subject VARCHAR(128) NOT NULL,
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
  event_name VARCHAR(128) NOT NULL,
  event_at DATETIME(6) NOT NULL
);

CREATE INDEX employees_dept_id_idx ON employees (dept_id);
CREATE INDEX employees_manager_id_idx ON employees (manager_id);
CREATE INDEX logins_emp_id_date_idx ON logins (emp_id, login_date);
CREATE INDEX sales_customer_id_idx ON sales (customer_id);
CREATE INDEX sales_sold_at_idx ON sales (sold_at);
CREATE INDEX events_user_id_at_idx ON events (user_id, event_at);
