SELECT f1.follower_id AS user_a, f1.followee_id AS user_b
FROM follows f1
INNER JOIN follows f2
  ON f1.follower_id = f2.followee_id
 AND f1.followee_id = f2.follower_id
WHERE f1.follower_id < f1.followee_id;
