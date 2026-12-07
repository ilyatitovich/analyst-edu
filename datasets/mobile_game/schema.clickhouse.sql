-- Mobile game ClickHouse schema (database selected by loader).

DROP TABLE IF EXISTS purchases;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS ab_assignments;
DROP TABLE IF EXISTS installs;

CREATE TABLE installs
(
  install_id Int64,
  platform LowCardinality(String),
  country FixedString(2),
  installed_at DateTime64(3, 'UTC'),
  campaign Nullable(String)
)
ENGINE = MergeTree
ORDER BY install_id;

CREATE TABLE ab_assignments
(
  install_id Int64,
  experiment_id LowCardinality(String),
  variant LowCardinality(String),
  assigned_at DateTime64(3, 'UTC')
)
ENGINE = MergeTree
ORDER BY (experiment_id, variant, install_id);

CREATE TABLE sessions
(
  session_id Int64,
  install_id Int64,
  started_at DateTime64(3, 'UTC'),
  duration_sec Int32,
  level_reached Int32
)
ENGINE = MergeTree
ORDER BY (started_at, session_id);

CREATE TABLE purchases
(
  purchase_id Int64,
  install_id Int64,
  purchased_at DateTime64(3, 'UTC'),
  product_id LowCardinality(String),
  amount_usd Decimal(10, 2),
  is_refunded UInt8
)
ENGINE = MergeTree
ORDER BY (purchased_at, purchase_id);
