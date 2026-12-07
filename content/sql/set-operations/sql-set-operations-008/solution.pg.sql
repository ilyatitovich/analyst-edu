SELECT acquisition_channel FROM users WHERE country = 'US'
UNION
SELECT acquisition_channel FROM users WHERE country = 'GB';
