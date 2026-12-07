-- Ecommerce OLTP schema (database selected by loader).

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS items;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE users (
  user_id BIGINT PRIMARY KEY,
  email VARCHAR(512) NOT NULL,
  country CHAR(2) NOT NULL,
  signup_at DATETIME(6) NOT NULL,
  acquisition_channel VARCHAR(128) NOT NULL
);

CREATE TABLE items (
  item_id BIGINT PRIMARY KEY,
  name VARCHAR(512) NOT NULL,
  category VARCHAR(128) NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1
);

CREATE TABLE orders (
  order_id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  status VARCHAR(64) NOT NULL,
  ordered_at DATETIME(6) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD',
  CONSTRAINT orders_user_id_fk FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE TABLE order_items (
  order_id BIGINT NOT NULL,
  item_id BIGINT NOT NULL,
  quantity INT NOT NULL,
  unit_price DECIMAL(10, 2) NOT NULL,
  PRIMARY KEY (order_id, item_id),
  CONSTRAINT order_items_order_id_fk FOREIGN KEY (order_id) REFERENCES orders (order_id),
  CONSTRAINT order_items_item_id_fk FOREIGN KEY (item_id) REFERENCES items (item_id),
  CONSTRAINT order_items_quantity_chk CHECK (quantity > 0)
);

CREATE TABLE sessions (
  session_id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  started_at DATETIME(6) NOT NULL,
  ended_at DATETIME(6),
  device VARCHAR(64) NOT NULL,
  landing_page VARCHAR(512),
  CONSTRAINT sessions_user_id_fk FOREIGN KEY (user_id) REFERENCES users (user_id)
);

CREATE INDEX orders_user_id_idx ON orders (user_id);
CREATE INDEX orders_ordered_at_idx ON orders (ordered_at);
CREATE INDEX order_items_item_id_idx ON order_items (item_id);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);
CREATE INDEX sessions_started_at_idx ON sessions (started_at);
