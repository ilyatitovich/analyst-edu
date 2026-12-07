SELECT student_id,
       maxIf(score, subject = 'math') AS math,
       maxIf(score, subject = 'physics') AS physics,
       maxIf(score, subject = 'english') AS english
FROM scores
GROUP BY student_id;
