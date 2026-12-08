CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL,
  secret TEXT
);
INSERT INTO customers VALUES (1, 'a@x.com', 'x'), (2, 'b@x.com', 'y');
