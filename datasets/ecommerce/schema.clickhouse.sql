-- Ecommerce ClickHouse schema (database selected by loader).

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS items;
DROP TABLE IF EXISTS users;

CREATE TABLE users
(
  user_id Int64,
  email String,
  country FixedString(2),
  signup_at DateTime64(3, 'UTC'),
  acquisition_channel LowCardinality(String)
)
ENGINE = MergeTree
ORDER BY user_id;

CREATE TABLE items
(
  item_id Int64,
  name String,
  category LowCardinality(String),
  price Decimal(10, 2),
  is_active UInt8
)
ENGINE = MergeTree
ORDER BY item_id;

CREATE TABLE orders
(
  order_id Int64,
  user_id Int64,
  status LowCardinality(String),
  ordered_at DateTime64(3, 'UTC'),
  currency FixedString(3)
)
ENGINE = MergeTree
ORDER BY (ordered_at, order_id);

CREATE TABLE order_items
(
  order_id Int64,
  item_id Int64,
  quantity Int32,
  unit_price Decimal(10, 2)
)
ENGINE = MergeTree
ORDER BY (order_id, item_id);

CREATE TABLE sessions
(
  session_id Int64,
  user_id Int64,
  started_at DateTime64(3, 'UTC'),
  ended_at Nullable(DateTime64(3, 'UTC')),
  device LowCardinality(String),
  landing_page Nullable(String)
)
ENGINE = MergeTree
ORDER BY (started_at, session_id);
