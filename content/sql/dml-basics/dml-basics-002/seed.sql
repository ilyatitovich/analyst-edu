CREATE TABLE orders (
  order_id INT PRIMARY KEY,
  status TEXT NOT NULL
);
INSERT INTO orders VALUES (1, 'new'), (2, 'new'), (3, 'new');
