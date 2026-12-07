SELECT user_id, email
FROM users
WHERE country = 'US'
  AND acquisition_channel = 'paid_search'
  AND signup_at >= '2025-01-01'
  AND signup_at < '2025-02-01';
