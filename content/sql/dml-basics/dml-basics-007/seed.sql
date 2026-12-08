CREATE TABLE customers (
  customer_id INT PRIMARY KEY,
  email TEXT NOT NULL
);
CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(customer_id),
  amount NUMERIC NOT NULL
);
