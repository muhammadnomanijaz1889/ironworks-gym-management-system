USE gym_management;

-- DDL: CREATE, ALTER, TRUNCATE, and DROP in an isolated temporary table.
CREATE TEMPORARY TABLE ddl_demo (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label VARCHAR(50) NOT NULL
);

ALTER TABLE ddl_demo
  ADD COLUMN note VARCHAR(100) NULL DEFAULT 'demo';

INSERT INTO ddl_demo (label) VALUES ('temporary DDL example');
TRUNCATE TABLE ddl_demo;
DROP TEMPORARY TABLE ddl_demo;

-- DML: INSERT, UPDATE, and DELETE without changing the gym records.
CREATE TEMPORARY TABLE dml_demo (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  label VARCHAR(50) NOT NULL
);

INSERT INTO dml_demo (label) VALUES ('first row'), ('row to update'), ('row to delete');
UPDATE dml_demo SET label = 'updated row' WHERE id = 2;
DELETE FROM dml_demo WHERE id = 3;
SELECT * FROM dml_demo ORDER BY id;
DROP TEMPORARY TABLE dml_demo;

-- Show the keys, defaults, and checks defined on the main tables.
SHOW CREATE TABLE members;
SHOW CREATE TABLE memberships;
SHOW CREATE TABLE payments;

-- DQL: SELECT, WHERE, DISTINCT, and ORDER BY.
SELECT id, member_code, full_name, email, phone
FROM members
ORDER BY full_name;

SELECT DISTINCT payment_method
FROM payments
ORDER BY payment_method;

-- Operators: arithmetic, comparison, logical, BETWEEN, IN, LIKE, and IS NULL.
SELECT name, price, price / duration_months AS price_per_month
FROM plans
WHERE price >= 3000 AND is_active = TRUE
ORDER BY price_per_month DESC;

SELECT member_code, full_name, age
FROM members
WHERE age BETWEEN 20 AND 25
  AND gender IN ('Male', 'Female')
  AND full_name LIKE 'A%';

SELECT id, full_name
FROM members
WHERE email IS NULL OR emergency_contact IS NULL;

-- Aggregate functions: COUNT, SUM, AVG, MIN, and MAX.
SELECT
  COUNT(*) AS paid_payment_count,
  SUM(amount) AS paid_total,
  AVG(amount) AS paid_average,
  MIN(amount) AS smallest_payment,
  MAX(amount) AS largest_payment
FROM payments
WHERE status = 'Paid';

-- GROUP BY and HAVING across related tables.
SELECT
  p.name AS plan_name,
  COUNT(ms.id) AS membership_count,
  COALESCE(SUM(pay.amount), 0) AS payment_total
FROM plans AS p
LEFT JOIN memberships AS ms ON ms.plan_id = p.id
LEFT JOIN payments AS pay ON pay.membership_id = ms.id
GROUP BY p.id, p.name
HAVING COUNT(ms.id) >= 1
ORDER BY payment_total DESC;

-- INNER JOIN: members with their membership plans.
SELECT m.member_code, m.full_name, p.name AS plan_name, ms.start_date, ms.end_date
FROM members AS m
INNER JOIN memberships AS ms ON ms.member_id = m.id
INNER JOIN plans AS p ON p.id = ms.plan_id
ORDER BY m.full_name, ms.start_date DESC;

-- LEFT JOIN: include members who do not have a membership.
SELECT m.member_code, m.full_name, ms.id AS membership_id
FROM members AS m
LEFT JOIN memberships AS ms ON ms.member_id = m.id
ORDER BY m.id;

-- RIGHT JOIN: preserve every member on the right side of the join.
SELECT m.member_code, m.full_name, ms.id AS membership_id
FROM memberships AS ms
RIGHT JOIN members AS m ON m.id = ms.member_id
ORDER BY m.id;

-- NATURAL JOIN: rename the membership primary key so only membership_id is common.
SELECT membership_id, member_id, plan_id, amount, paid_on
FROM (
  SELECT id AS membership_id, member_id, plan_id
  FROM memberships
) AS membership_data
NATURAL JOIN (
  SELECT membership_id, amount, paid_on
  FROM payments
) AS payment_data
ORDER BY membership_id;

-- SELF JOIN: find distinct members who joined on the same date.
SELECT
  first_member.full_name AS member_one,
  second_member.full_name AS member_two,
  first_member.joined_on
FROM members AS first_member
INNER JOIN members AS second_member
  ON first_member.joined_on = second_member.joined_on
  AND first_member.id < second_member.id;

-- Simple subquery: plans priced above the average plan price.
SELECT name, price
FROM plans
WHERE price > (SELECT AVG(price) FROM plans)
ORDER BY price DESC;

-- Correlated subquery: members with a currently active membership.
SELECT m.member_code, m.full_name
FROM members AS m
WHERE EXISTS (
  SELECT 1
  FROM memberships AS ms
  WHERE ms.member_id = m.id
    AND CURDATE() BETWEEN ms.start_date AND ms.end_date
);

-- Views: create and query a membership status view.
CREATE OR REPLACE VIEW vw_membership_status AS
SELECT
  ms.id AS membership_id,
  m.member_code,
  m.full_name AS member_name,
  p.name AS plan_name,
  ms.start_date,
  ms.end_date,
  CASE
    WHEN CURDATE() < ms.start_date THEN 'Upcoming'
    WHEN CURDATE() > ms.end_date THEN 'Expired'
    WHEN ms.end_date <= DATE_ADD(CURDATE(), INTERVAL 7 DAY) THEN 'Expiring Soon'
    ELSE 'Active'
  END AS membership_status
FROM memberships AS ms
INNER JOIN members AS m ON m.id = ms.member_id
INNER JOIN plans AS p ON p.id = ms.plan_id;

SELECT * FROM vw_membership_status ORDER BY end_date;

-- Transactions: COMMIT a change, then demonstrate ROLLBACK and SAVEPOINT.
CREATE TEMPORARY TABLE transaction_demo (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  amount DECIMAL(10, 2) NOT NULL
) ENGINE = InnoDB;

START TRANSACTION;
INSERT INTO transaction_demo (amount) VALUES (100.00);
SAVEPOINT after_insert;
UPDATE transaction_demo SET amount = amount + 25.00 WHERE id = 1;
ROLLBACK TO SAVEPOINT after_insert;
COMMIT;

SELECT * FROM transaction_demo;

START TRANSACTION;
DELETE FROM transaction_demo WHERE id = 1;
ROLLBACK;

SELECT * FROM transaction_demo;
DROP TEMPORARY TABLE transaction_demo;

-- Optional security example for MySQL 8.0+ (run with an administrator account).
-- CREATE ROLE IF NOT EXISTS 'gym_read_only';
-- GRANT SELECT ON gym_management.* TO 'gym_read_only';
-- CREATE USER 'gym_reader'@'localhost' IDENTIFIED BY 'replace-with-a-unique-secret';
-- GRANT 'gym_read_only' TO 'gym_reader'@'localhost';
-- SET DEFAULT ROLE 'gym_read_only' TO 'gym_reader'@'localhost';
-- SHOW GRANTS FOR 'gym_reader'@'localhost';
