-- Mobile game schema (search_path / database set by loader).

DROP TABLE IF EXISTS purchases CASCADE;
DROP TABLE IF EXISTS sessions CASCADE;
DROP TABLE IF EXISTS ab_assignments CASCADE;
DROP TABLE IF EXISTS installs CASCADE;

CREATE TABLE installs (
  install_id BIGINT PRIMARY KEY,
  platform TEXT NOT NULL,
  country CHAR(2) NOT NULL,
  installed_at TIMESTAMPTZ NOT NULL,
  campaign TEXT
);

CREATE TABLE ab_assignments (
  install_id BIGINT PRIMARY KEY REFERENCES installs (install_id),
  experiment_id TEXT NOT NULL,
  variant TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE sessions (
  session_id BIGINT PRIMARY KEY,
  install_id BIGINT NOT NULL REFERENCES installs (install_id),
  started_at TIMESTAMPTZ NOT NULL,
  duration_sec INT NOT NULL,
  level_reached INT NOT NULL
);

CREATE TABLE purchases (
  purchase_id BIGINT PRIMARY KEY,
  install_id BIGINT NOT NULL REFERENCES installs (install_id),
  purchased_at TIMESTAMPTZ NOT NULL,
  product_id TEXT NOT NULL,
  amount_usd NUMERIC(10, 2) NOT NULL,
  is_refunded BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE INDEX sessions_install_id_idx ON sessions (install_id);
CREATE INDEX sessions_started_at_idx ON sessions (started_at);
CREATE INDEX purchases_install_id_idx ON purchases (install_id);
CREATE INDEX purchases_purchased_at_idx ON purchases (purchased_at);
CREATE INDEX ab_assignments_experiment_idx ON ab_assignments (experiment_id, variant);
