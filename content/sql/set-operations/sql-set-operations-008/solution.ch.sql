SELECT acquisition_channel FROM users WHERE country = 'US'
UNION DISTINCT
SELECT acquisition_channel FROM users WHERE country = 'GB';
