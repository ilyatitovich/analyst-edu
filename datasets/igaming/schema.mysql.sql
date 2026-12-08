CREATE TABLE IF NOT EXISTS players (
  player_id BIGINT PRIMARY KEY,
  registered_at TIMESTAMP(3) NOT NULL,
  country CHAR(2) NOT NULL,
  channel TEXT NOT NULL,
  jurisdiction TEXT NOT NULL,
  is_self_excluded TINYINT(1) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS deposits (
  deposit_id BIGINT PRIMARY KEY,
  player_id BIGINT NOT NULL,
  deposited_at TIMESTAMP(3) NOT NULL,
  amount_usd DECIMAL(12, 2) NOT NULL,
  status TEXT NOT NULL,
  is_first_deposit TINYINT(1) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS ab_assignments (
  player_id BIGINT PRIMARY KEY,
  experiment_id TEXT NOT NULL,
  variant TEXT NOT NULL,
  assigned_at TIMESTAMP(3) NOT NULL
);

CREATE TABLE IF NOT EXISTS bets (
  bet_id BIGINT PRIMARY KEY,
  player_id BIGINT NOT NULL,
  placed_at TIMESTAMP(3) NOT NULL,
  product TEXT NOT NULL,
  stake_usd DECIMAL(12, 2) NOT NULL,
  winnings_usd DECIMAL(12, 2) NOT NULL,
  jurisdiction TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS bonuses (
  bonus_id BIGINT PRIMARY KEY,
  player_id BIGINT NOT NULL,
  granted_at TIMESTAMP(3) NOT NULL,
  bonus_type TEXT NOT NULL,
  bonus_cost_usd DECIMAL(12, 2) NOT NULL
);
