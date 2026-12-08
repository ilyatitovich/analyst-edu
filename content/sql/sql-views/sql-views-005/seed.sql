CREATE TABLE people (id INT PRIMARY KEY, name TEXT NOT NULL);
INSERT INTO people VALUES (1, 'ada');
CREATE VIEW v_names AS SELECT name FROM people;
