CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT REFERENCES customers(customer_id),
  amount NUMERIC NOT NULL
);
INSERT INTO customers VALUES (1, 'a@x.com');
INSERT INTO orders VALUES (10, 1, 5.5);
