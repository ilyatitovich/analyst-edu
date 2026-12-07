CREATE TABLE IF NOT EXISTS accounts (
  account_id BIGINT PRIMARY KEY,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  account_type TEXT NOT NULL,
  parent_account_id BIGINT
);

CREATE TABLE IF NOT EXISTS cost_centres (
  cost_centre_id BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  department TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gl_entries (
  entry_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts(account_id),
  cost_centre_id BIGINT REFERENCES cost_centres(cost_centre_id),
  entry_date DATE NOT NULL,
  amount_usd NUMERIC(14, 2) NOT NULL,
  memo TEXT
);

CREATE TABLE IF NOT EXISTS budgets (
  budget_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts(account_id),
  cost_centre_id BIGINT REFERENCES cost_centres(cost_centre_id),
  period_month DATE NOT NULL,
  budget_usd NUMERIC(14, 2) NOT NULL
);

CREATE TABLE IF NOT EXISTS monthly_revenue (
  month_id BIGINT PRIMARY KEY,
  period_month DATE NOT NULL,
  segment TEXT NOT NULL,
  revenue_usd NUMERIC(14, 2) NOT NULL,
  cogs_usd NUMERIC(14, 2) NOT NULL
);
