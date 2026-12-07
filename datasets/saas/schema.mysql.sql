-- SaaS subscription schema (database selected by loader).

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS invoices;
DROP TABLE IF EXISTS subscriptions;
DROP TABLE IF EXISTS accounts;
DROP TABLE IF EXISTS plans;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE plans (
  plan_id BIGINT PRIMARY KEY,
  plan_code VARCHAR(64) NOT NULL UNIQUE,
  name VARCHAR(256) NOT NULL,
  monthly_price DECIMAL(10, 2) NOT NULL,
  seats_included INT NOT NULL
);

CREATE TABLE accounts (
  account_id BIGINT PRIMARY KEY,
  company_name VARCHAR(512) NOT NULL,
  country CHAR(2) NOT NULL,
  industry VARCHAR(128) NOT NULL,
  created_at DATETIME(6) NOT NULL
);

CREATE TABLE subscriptions (
  subscription_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL,
  plan_id BIGINT NOT NULL,
  status VARCHAR(64) NOT NULL,
  started_at DATETIME(6) NOT NULL,
  ended_at DATETIME(6),
  mrr DECIMAL(10, 2) NOT NULL,
  CONSTRAINT subscriptions_account_id_fk FOREIGN KEY (account_id) REFERENCES accounts (account_id),
  CONSTRAINT subscriptions_plan_id_fk FOREIGN KEY (plan_id) REFERENCES plans (plan_id)
);

CREATE TABLE invoices (
  invoice_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL,
  subscription_id BIGINT NOT NULL,
  issued_at DATETIME(6) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  status VARCHAR(64) NOT NULL,
  CONSTRAINT invoices_account_id_fk FOREIGN KEY (account_id) REFERENCES accounts (account_id),
  CONSTRAINT invoices_subscription_id_fk FOREIGN KEY (subscription_id) REFERENCES subscriptions (subscription_id)
);

CREATE TABLE events (
  event_id BIGINT PRIMARY KEY,
  account_id BIGINT NOT NULL,
  event_name VARCHAR(128) NOT NULL,
  event_at DATETIME(6) NOT NULL,
  properties JSON,
  CONSTRAINT events_account_id_fk FOREIGN KEY (account_id) REFERENCES accounts (account_id)
);

CREATE INDEX subscriptions_account_id_idx ON subscriptions (account_id);
CREATE INDEX invoices_issued_at_idx ON invoices (issued_at);
CREATE INDEX events_account_id_idx ON events (account_id);
CREATE INDEX events_event_at_idx ON events (event_at);
