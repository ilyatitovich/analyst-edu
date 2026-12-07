SELECT student_id,
       MAX(CASE WHEN subject = 'math' THEN score END) AS math,
       MAX(CASE WHEN subject = 'physics' THEN score END) AS physics,
       MAX(CASE WHEN subject = 'english' THEN score END) AS english
FROM scores
GROUP BY student_id;
