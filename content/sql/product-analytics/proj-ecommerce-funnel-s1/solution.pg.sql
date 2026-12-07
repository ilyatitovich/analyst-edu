SELECT count(DISTINCT user_id)::bigint AS users_with_session
FROM sessions;
