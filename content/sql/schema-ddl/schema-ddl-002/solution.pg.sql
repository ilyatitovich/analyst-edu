CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL REFERENCES customers(customer_id),
  amount NUMERIC(10,2) NOT NULL CHECK (amount >= 0)
);
