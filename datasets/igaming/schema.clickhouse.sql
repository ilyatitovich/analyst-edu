CREATE TABLE IF NOT EXISTS players (
  player_id UInt64,
  registered_at DateTime64(3, 'UTC'),
  country FixedString(2),
  channel String,
  jurisdiction String,
  is_self_excluded UInt8
) ENGINE = MergeTree ORDER BY player_id;

CREATE TABLE IF NOT EXISTS deposits (
  deposit_id UInt64,
  player_id UInt64,
  deposited_at DateTime64(3, 'UTC'),
  amount_usd Float64,
  status String,
  is_first_deposit UInt8
) ENGINE = MergeTree ORDER BY (player_id, deposited_at);

CREATE TABLE IF NOT EXISTS ab_assignments (
  player_id UInt64,
  experiment_id String,
  variant String,
  assigned_at DateTime64(3, 'UTC')
) ENGINE = MergeTree ORDER BY (experiment_id, player_id);

CREATE TABLE IF NOT EXISTS bets (
  bet_id UInt64,
  player_id UInt64,
  placed_at DateTime64(3, 'UTC'),
  product String,
  stake_usd Float64,
  winnings_usd Float64,
  jurisdiction String
) ENGINE = MergeTree ORDER BY (player_id, placed_at);

CREATE TABLE IF NOT EXISTS bonuses (
  bonus_id UInt64,
  player_id UInt64,
  granted_at DateTime64(3, 'UTC'),
  bonus_type String,
  bonus_cost_usd Float64
) ENGINE = MergeTree ORDER BY (player_id, granted_at);
