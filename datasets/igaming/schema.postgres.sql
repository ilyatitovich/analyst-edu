-- iGaming schema (search_path / database set by loader).

DROP TABLE IF EXISTS bonuses CASCADE;
DROP TABLE IF EXISTS bets CASCADE;
DROP TABLE IF EXISTS ab_assignments CASCADE;
DROP TABLE IF EXISTS deposits CASCADE;
DROP TABLE IF EXISTS players CASCADE;

CREATE TABLE players (
  player_id BIGINT PRIMARY KEY,
  registered_at TIMESTAMPTZ NOT NULL,
  country CHAR(2) NOT NULL,
  channel TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  is_self_excluded BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE deposits (
  deposit_id BIGINT PRIMARY KEY,
  player_id BIGINT NOT NULL REFERENCES players (player_id),
  deposited_at TIMESTAMPTZ NOT NULL,
  amount_usd NUMERIC(12, 2) NOT NULL,
  status TEXT NOT NULL,
  is_first_deposit BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE ab_assignments (
  player_id BIGINT PRIMARY KEY REFERENCES players (player_id),
  experiment_id TEXT NOT NULL,
  variant TEXT NOT NULL,
  assigned_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE bets (
  bet_id BIGINT PRIMARY KEY,
  player_id BIGINT NOT NULL REFERENCES players (player_id),
  placed_at TIMESTAMPTZ NOT NULL,
  product TEXT NOT NULL,
  stake_usd NUMERIC(12, 2) NOT NULL,
  winnings_usd NUMERIC(12, 2) NOT NULL,
  jurisdiction TEXT NOT NULL
);

CREATE TABLE bonuses (
  bonus_id BIGINT PRIMARY KEY,
  player_id BIGINT NOT NULL REFERENCES players (player_id),
  granted_at TIMESTAMPTZ NOT NULL,
  bonus_type TEXT NOT NULL,
  bonus_cost_usd NUMERIC(12, 2) NOT NULL
);

CREATE INDEX deposits_player_id_idx ON deposits (player_id);
CREATE INDEX deposits_deposited_at_idx ON deposits (deposited_at);
CREATE INDEX bets_player_id_idx ON bets (player_id);
CREATE INDEX bets_placed_at_idx ON bets (placed_at);
CREATE INDEX bonuses_player_id_idx ON bonuses (player_id);
CREATE INDEX bonuses_granted_at_idx ON bonuses (granted_at);
CREATE INDEX ab_assignments_experiment_idx ON ab_assignments (experiment_id, variant);
