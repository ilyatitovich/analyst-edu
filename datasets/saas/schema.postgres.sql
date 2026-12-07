-- SaaS subscription schema (search_path / database set by loader).

DROP TABLE IF EXISTS events CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS accounts CASCADE;
DROP TABLE IF EXISTS plans CASCADE;

CREATE TABLE plans (
  plan_id BIGINT PRIMARY KEY,
  plan_code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  monthly_price NUMERIC(10, 2) NOT NULL,
  seats_included INT NOT NULL
);

CREATE TABLE accounts (
  account_id BIGINT PRIMARY KEY,
  company_name TEXT NOT NULL,
  country CHAR(2) NOT NULL,
  industry TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE subscriptions (
  subscription_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts (account_id),
  plan_id BIGINT NOT NULL REFERENCES plans (plan_id),
  status TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  mrr NUMERIC(10, 2) NOT NULL
);

CREATE TABLE invoices (
  invoice_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts (account_id),
  subscription_id BIGINT NOT NULL REFERENCES subscriptions (subscription_id),
  issued_at TIMESTAMPTZ NOT NULL,
  amount NUMERIC(10, 2) NOT NULL,
  status TEXT NOT NULL
);

CREATE TABLE events (
  event_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL REFERENCES accounts (account_id),
  event_name TEXT NOT NULL,
  event_at TIMESTAMPTZ NOT NULL,
  properties JSONB
);

CREATE INDEX subscriptions_account_id_idx ON subscriptions (account_id);
CREATE INDEX invoices_issued_at_idx ON invoices (issued_at);
CREATE INDEX events_account_id_idx ON events (account_id);
CREATE INDEX events_event_at_idx ON events (event_at);
