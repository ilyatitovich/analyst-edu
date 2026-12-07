CREATE TABLE IF NOT EXISTS campaigns (
  campaign_id BIGINT PRIMARY KEY,
  name TEXT NOT NULL,
  channel TEXT NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  objective TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ad_spend (
  spend_id BIGINT PRIMARY KEY,
  campaign_id BIGINT NOT NULL REFERENCES campaigns(campaign_id),
  spend_date DATE NOT NULL,
  channel TEXT NOT NULL,
  spend_usd NUMERIC(12, 2) NOT NULL,
  impressions BIGINT NOT NULL,
  clicks BIGINT NOT NULL
);

CREATE TABLE IF NOT EXISTS touchpoints (
  touchpoint_id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  campaign_id BIGINT REFERENCES campaigns(campaign_id),
  channel TEXT NOT NULL,
  touched_at TIMESTAMPTZ NOT NULL,
  event_type TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS conversions (
  conversion_id BIGINT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  converted_at TIMESTAMPTZ NOT NULL,
  revenue_usd NUMERIC(12, 2) NOT NULL,
  attribution_campaign_id BIGINT REFERENCES campaigns(campaign_id)
);
