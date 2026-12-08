CREATE TABLE enrollments (
  student_id INT,
  course_id INT,
  enrolled_on DATE NOT NULL,
  PRIMARY KEY (student_id, course_id)
);
