CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
CREATE TABLE staging (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
INSERT INTO staging VALUES (10, 's@x.com'), (11, 't@x.com');
