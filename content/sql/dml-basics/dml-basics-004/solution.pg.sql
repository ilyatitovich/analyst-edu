INSERT INTO customers (customer_id, email)
SELECT customer_id, email FROM staging;
