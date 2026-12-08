CREATE TABLE tickets (
  id INT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('open', 'closed'))
);
