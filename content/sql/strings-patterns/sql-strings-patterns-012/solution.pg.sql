WITH norm AS (
  SELECT
    CASE
      WHEN landing_page IS NULL THEN 'unknown'
      ELSE (
        CASE
          WHEN lower(landing_page) <> '/' AND right(lower(landing_page), 1) = '/'
            THEN left(lower(landing_page), length(lower(landing_page)) - 1)
          ELSE lower(landing_page)
        END
      )
    END AS landing_page
  FROM sessions
)
SELECT landing_page, count(*)::bigint AS session_count
FROM norm
GROUP BY 1;
