CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  customer_id INT NOT NULL,
  amount NUMERIC NOT NULL
);
INSERT INTO orders VALUES (1, 1, 10), (2, 1, 5), (3, 2, 7);
