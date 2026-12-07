-- SaaS ClickHouse schema (database selected by loader).

DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS accounts;
DROP TABLE IF EXISTS plans;

CREATE TABLE plans
(
  plan_id Int64,
  plan_code LowCardinality(String),
  name String,
  monthly_price Decimal(10, 2),
  seats_included Int32
)
ENGINE = MergeTree
ORDER BY plan_id;

CREATE TABLE accounts
(
  account_id Int64,
  company_name String,
  country FixedString(2),
  industry LowCardinality(String),
  created_at DateTime64(3, 'UTC')
)
ENGINE = MergeTree
ORDER BY account_id;

CREATE TABLE subscriptions
(
  subscription_id Int64,
  account_id Int64,
  plan_id Int64,
  status LowCardinality(String),
  started_at DateTime64(3, 'UTC'),
  ended_at Nullable(DateTime64(3, 'UTC')),
  mrr Decimal(10, 2)
)
ENGINE = MergeTree
ORDER BY (account_id, subscription_id);

CREATE TABLE invoices
(
  invoice_id Int64,
  account_id Int64,
  subscription_id Int64,
  issued_at DateTime64(3, 'UTC'),
  amount Decimal(10, 2),
  status LowCardinality(String)
)
ENGINE = MergeTree
ORDER BY (issued_at, invoice_id);

CREATE TABLE events
(
  event_id Int64,
  account_id Int64,
  event_name LowCardinality(String),
  event_at DateTime64(3, 'UTC'),
  properties String
)
ENGINE = MergeTree
ORDER BY (event_at, event_id);
