CREATE TABLE profiles (
  user_id INT PRIMARY KEY,
  nickname TEXT NOT NULL,
  CONSTRAINT profiles_nickname_key UNIQUE (nickname)
);
