CREATE TABLE IF NOT EXISTS campaigns (
  campaign_id UInt64,
  name String,
  channel String,
  start_date Date,
  end_date Nullable(Date),
  objective String
) ENGINE = MergeTree ORDER BY campaign_id;

CREATE TABLE IF NOT EXISTS ad_spend (
  spend_id UInt64,
  campaign_id UInt64,
  spend_date Date,
  channel String,
  spend_usd Float64,
  impressions UInt64,
  clicks UInt64
) ENGINE = MergeTree ORDER BY (spend_date, campaign_id);

CREATE TABLE IF NOT EXISTS touchpoints (
  touchpoint_id UInt64,
  user_id UInt64,
  campaign_id Nullable(UInt64),
  channel String,
  touched_at DateTime64(3, 'UTC'),
  event_type String
) ENGINE = MergeTree ORDER BY (user_id, touched_at);

CREATE TABLE IF NOT EXISTS conversions (
  conversion_id UInt64,
  user_id UInt64,
  converted_at DateTime64(3, 'UTC'),
  revenue_usd Float64,
  attribution_campaign_id Nullable(UInt64)
) ENGINE = MergeTree ORDER BY (converted_at, user_id);
