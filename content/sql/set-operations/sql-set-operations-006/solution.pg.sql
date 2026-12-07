SELECT country FROM users
INTERSECT
SELECT country FROM users WHERE acquisition_channel = 'paid';
