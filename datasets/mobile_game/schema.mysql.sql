-- Mobile game schema (database selected by loader).

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS purchases;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS ab_assignments;
DROP TABLE IF EXISTS installs;
SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE installs (
  install_id BIGINT PRIMARY KEY,
  platform VARCHAR(64) NOT NULL,
  country CHAR(2) NOT NULL,
  installed_at DATETIME(6) NOT NULL,
  campaign VARCHAR(256)
);

CREATE TABLE ab_assignments (
  install_id BIGINT PRIMARY KEY,
  experiment_id VARCHAR(128) NOT NULL,
  variant VARCHAR(64) NOT NULL,
  assigned_at DATETIME(6) NOT NULL,
  CONSTRAINT ab_assignments_install_id_fk FOREIGN KEY (install_id) REFERENCES installs (install_id)
);

CREATE TABLE sessions (
  session_id BIGINT PRIMARY KEY,
  install_id BIGINT NOT NULL,
  started_at DATETIME(6) NOT NULL,
  duration_sec INT NOT NULL,
  level_reached INT NOT NULL,
  CONSTRAINT sessions_install_id_fk FOREIGN KEY (install_id) REFERENCES installs (install_id)
);

CREATE TABLE purchases (
  purchase_id BIGINT PRIMARY KEY,
  install_id BIGINT NOT NULL,
  purchased_at DATETIME(6) NOT NULL,
  product_id VARCHAR(128) NOT NULL,
  amount_usd DECIMAL(10, 2) NOT NULL,
  is_refunded TINYINT(1) NOT NULL DEFAULT 0,
  CONSTRAINT purchases_install_id_fk FOREIGN KEY (install_id) REFERENCES installs (install_id)
);

CREATE INDEX sessions_install_id_idx ON sessions (install_id);
CREATE INDEX sessions_started_at_idx ON sessions (started_at);
CREATE INDEX purchases_install_id_idx ON purchases (install_id);
CREATE INDEX purchases_purchased_at_idx ON purchases (purchased_at);
CREATE INDEX ab_assignments_experiment_idx ON ab_assignments (experiment_id, variant);
