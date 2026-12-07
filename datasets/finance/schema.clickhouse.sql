CREATE TABLE IF NOT EXISTS accounts (
  account_id UInt64,
  code String,
  name String,
  account_type String,
  parent_account_id Nullable(UInt64)
) ENGINE = MergeTree ORDER BY account_id;

CREATE TABLE IF NOT EXISTS cost_centres (
  cost_centre_id UInt64,
  name String,
  department String
) ENGINE = MergeTree ORDER BY cost_centre_id;

CREATE TABLE IF NOT EXISTS gl_entries (
  entry_id UInt64,
  account_id UInt64,
  cost_centre_id Nullable(UInt64),
  entry_date Date,
  amount_usd Float64,
  memo String
) ENGINE = MergeTree ORDER BY (entry_date, account_id);

CREATE TABLE IF NOT EXISTS budgets (
  budget_id UInt64,
  account_id UInt64,
  cost_centre_id Nullable(UInt64),
  period_month Date,
  budget_usd Float64
) ENGINE = MergeTree ORDER BY (period_month, account_id);

CREATE TABLE IF NOT EXISTS monthly_revenue (
  month_id UInt64,
  period_month Date,
  segment String,
  revenue_usd Float64,
  cogs_usd Float64
) ENGINE = MergeTree ORDER BY (period_month, segment);
