WITH channel_country AS (
  SELECT
    acquisition_channel,
    country,
    COUNT(*)::bigint AS user_count
  FROM users
  GROUP BY acquisition_channel, country
),
ranked AS (
  SELECT
    acquisition_channel,
    country,
    user_count,
    ROW_NUMBER() OVER (
      PARTITION BY acquisition_channel
      ORDER BY user_count DESC, country
    ) AS country_rank
  FROM channel_country
)
SELECT acquisition_channel, country, user_count, country_rank
FROM ranked
WHERE country_rank <= 3;
