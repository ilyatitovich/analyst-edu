CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  status TEXT NOT NULL
);
INSERT INTO orders VALUES (1, 'paid'), (2, 'cancelled'), (3, 'cancelled');
