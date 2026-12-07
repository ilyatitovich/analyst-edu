-- Ecommerce OLTP schema (search_path / database set by loader).

DROP TABLE IF EXISTS order_items CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS items CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  user_id BIGINT PRIMARY KEY,
  email TEXT NOT NULL,
  country CHAR(2) NOT NULL,
  signup_at TIMESTAMPTZ NOT NULL,
  acquisition_channel TEXT NOT NULL
);

CREATE TABLE items (
  item_id BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE orders (
  order_id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users (user_id),
  status TEXT NOT NULL,
  ordered_at TIMESTAMPTZ NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'USD'
);

CREATE TABLE order_items (
  order_id BIGINT NOT NULL REFERENCES orders (order_id),
  item_id BIGINT NOT NULL REFERENCES items (item_id),
  quantity INT NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(10, 2) NOT NULL,
  PRIMARY KEY (order_id, item_id)
);

CREATE TABLE sessions (
  session_id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL REFERENCES users (user_id),
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  device TEXT NOT NULL,
  landing_page TEXT
);

CREATE INDEX orders_user_id_idx ON orders (user_id);
CREATE INDEX orders_ordered_at_idx ON orders (ordered_at);
CREATE INDEX order_items_item_id_idx ON order_items (item_id);
CREATE INDEX sessions_user_id_idx ON sessions (user_id);
CREATE INDEX sessions_started_at_idx ON sessions (started_at);
