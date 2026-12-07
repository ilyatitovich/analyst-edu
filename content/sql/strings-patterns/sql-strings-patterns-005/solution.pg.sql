SELECT DISTINCT trim(landing_page) AS landing_page
FROM sessions
WHERE landing_page IS NOT NULL;
