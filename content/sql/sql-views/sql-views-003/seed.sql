CREATE TABLE items (
  item_id INT PRIMARY KEY,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL
);
INSERT INTO items VALUES (1, 'a', true), (2, 'b', false), (3, 'c', true);
