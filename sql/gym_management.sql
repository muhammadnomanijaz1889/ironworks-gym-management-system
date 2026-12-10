CREATE DATABASE IF NOT EXISTS gym_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gym_management;

CREATE TABLE IF NOT EXISTS trainers (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  trainer_code VARCHAR(20) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  specialty VARCHAR(120) NOT NULL,
  phone VARCHAR(30) NULL,
  monthly_salary DECIMAL(10, 2) NOT NULL DEFAULT 0,
  status VARCHAR(20) NOT NULL DEFAULT 'Active',
  CONSTRAINT chk_trainers_salary CHECK (monthly_salary >= 0),
  CONSTRAINT chk_trainers_status CHECK (status IN ('Active', 'On Leave'))
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS members (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  member_code VARCHAR(20) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NULL UNIQUE,
  phone VARCHAR(30) NULL,
  gender VARCHAR(10) NOT NULL,
  age TINYINT UNSIGNED NOT NULL,
  emergency_contact VARCHAR(120) NULL,
  joined_on DATE NOT NULL DEFAULT (CURRENT_DATE),
  notes VARCHAR(500) NULL,
  CONSTRAINT chk_members_gender CHECK (gender IN ('Male', 'Female', 'Other')),
  CONSTRAINT chk_members_age CHECK (age > 0)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS plans (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  duration_months SMALLINT UNSIGNED NOT NULL,
  price DECIMAL(10, 2) NOT NULL,
  description VARCHAR(300) NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT chk_plans_duration CHECK (duration_months > 0),
  CONSTRAINT chk_plans_price CHECK (price >= 0)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS memberships (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  member_id INT UNSIGNED NOT NULL,
  plan_id INT UNSIGNED NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  CONSTRAINT fk_memberships_member FOREIGN KEY (member_id)
    REFERENCES members (id) ON DELETE CASCADE,
  CONSTRAINT fk_memberships_plan FOREIGN KEY (plan_id)
    REFERENCES plans (id) ON DELETE RESTRICT,
  CONSTRAINT chk_memberships_dates CHECK (end_date >= start_date)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  membership_id INT UNSIGNED NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,
  paid_on DATE NOT NULL DEFAULT (CURRENT_DATE),
  payment_method VARCHAR(40) NOT NULL DEFAULT 'Cash',
  status VARCHAR(20) NOT NULL DEFAULT 'Paid',
  CONSTRAINT fk_payments_membership FOREIGN KEY (membership_id)
    REFERENCES memberships (id) ON DELETE CASCADE,
  CONSTRAINT chk_payments_amount CHECK (amount >= 0),
  CONSTRAINT chk_payments_method CHECK (
    payment_method IN ('Cash', 'Bank Transfer', 'JazzCash', 'Easypaisa', 'Card')
  ),
  CONSTRAINT chk_payments_status CHECK (status IN ('Paid', 'Pending'))
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS attendance (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  member_id INT UNSIGNED NOT NULL,
  attended_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  checked_out_at DATETIME NULL,
  CONSTRAINT fk_attendance_member FOREIGN KEY (member_id)
    REFERENCES members (id) ON DELETE CASCADE,
  CONSTRAINT chk_attendance_times CHECK (
    checked_out_at IS NULL OR checked_out_at >= attended_at
  )
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS workout_plans (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  member_id INT UNSIGNED NOT NULL,
  trainer_id INT UNSIGNED NULL,
  title VARCHAR(120) NOT NULL,
  details TEXT NULL,
  created_on DATE NOT NULL DEFAULT (CURRENT_DATE),
  CONSTRAINT fk_workouts_member FOREIGN KEY (member_id)
    REFERENCES members (id) ON DELETE CASCADE,
  CONSTRAINT fk_workouts_trainer FOREIGN KEY (trainer_id)
    REFERENCES trainers (id) ON DELETE SET NULL
) ENGINE = InnoDB;

INSERT INTO trainers
  (id, trainer_code, full_name, specialty, phone, monthly_salary, status)
VALUES
  (1, 'TRN-01', 'Hamza Tariq', 'Strength & Conditioning', '0300-4821930', 85000, 'Active'),
  (2, 'TRN-02', 'Usman Raza', 'Bodybuilding & Hypertrophy', '0321-9045123', 78000, 'Active'),
  (3, 'TRN-03', 'Ayesha Siddiqui', 'HIIT & Fat Loss', '0333-7128490', 82000, 'Active'),
  (4, 'TRN-04', 'Bilal Mahmood', 'Powerlifting', '0345-6190442', 90000, 'On Leave')
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  specialty = VALUES(specialty),
  phone = VALUES(phone),
  monthly_salary = VALUES(monthly_salary),
  status = VALUES(status);

INSERT INTO members
  (id, member_code, full_name, email, phone, gender, age, emergency_contact, joined_on, notes)
VALUES
  (1, 'MEM-1001', 'Ali Hassan', 'ali.hassan@example.com', '0301-8841209', 'Male', 22, '0300-4119022', '2026-01-10', 'Strength training'),
  (2, 'MEM-1002', 'Zainab Tariq', 'zainab.tariq@example.com', '0334-9012773', 'Female', 24, '0333-4567123', '2026-02-15', 'Morning sessions'),
  (3, 'MEM-1003', 'Saad Abdullah', 'saad.abdullah@example.com', '0312-5589041', 'Male', 21, '0300-9811204', '2026-01-10', 'Student plan'),
  (4, 'MEM-1004', 'Fatima Noor', NULL, '0322-7741290', 'Female', 26, '0321-4409112', '2026-04-20', 'Interested in personal training'),
  (5, 'MEM-1005', 'Danish Raza', 'danish.raza@example.com', '0341-6620193', 'Male', 28, NULL, '2026-05-05', NULL),
  (6, 'MEM-1006', 'Muneeb Khalid', NULL, '0305-7741280', 'Male', 23, NULL, '2026-12-01', 'New member; membership not selected yet')
ON DUPLICATE KEY UPDATE
  full_name = VALUES(full_name),
  email = VALUES(email),
  phone = VALUES(phone),
  gender = VALUES(gender),
  age = VALUES(age),
  emergency_contact = VALUES(emergency_contact),
  joined_on = VALUES(joined_on),
  notes = VALUES(notes);

INSERT INTO plans (id, name, duration_months, price, description, is_active)
VALUES
  (1, 'Monthly Standard', 1, 4500.00, 'Standard gym floor access', TRUE),
  (2, 'University Student Pass', 1, 3200.00, 'Discounted student membership', TRUE),
  (3, 'Quarterly Pro', 3, 12000.00, 'Includes trainer check-ins', TRUE),
  (4, 'Annual VIP', 12, 42000.00, 'Annual membership with priority coaching', TRUE)
ON DUPLICATE KEY UPDATE
  duration_months = VALUES(duration_months),
  price = VALUES(price),
  description = VALUES(description),
  is_active = VALUES(is_active);

INSERT INTO memberships (id, member_id, plan_id, start_date, end_date)
VALUES
  (1, 1, 3, '2026-11-15', '2027-02-14'),
  (2, 2, 4, '2026-06-01', '2027-05-31'),
  (3, 3, 2, '2026-11-20', '2026-12-19'),
  (4, 4, 3, '2026-09-01', '2026-11-30'),
  (5, 5, 1, '2026-10-01', '2026-10-31'),
  (6, 1, 1, '2026-10-01', '2026-10-31')
ON DUPLICATE KEY UPDATE
  member_id = VALUES(member_id),
  plan_id = VALUES(plan_id),
  start_date = VALUES(start_date),
  end_date = VALUES(end_date);

INSERT INTO payments (id, membership_id, amount, paid_on, payment_method, status)
VALUES
  (1, 1, 12000.00, '2026-11-15', 'JazzCash', 'Paid'),
  (2, 2, 42000.00, '2026-06-01', 'Bank Transfer', 'Paid'),
  (3, 3, 3200.00, '2026-11-20', 'Cash', 'Paid'),
  (4, 4, 12000.00, '2026-09-01', 'Easypaisa', 'Paid'),
  (5, 5, 4500.00, '2026-10-01', 'Card', 'Pending'),
  (6, 6, 4500.00, '2026-10-01', 'Cash', 'Paid')
ON DUPLICATE KEY UPDATE
  membership_id = VALUES(membership_id),
  amount = VALUES(amount),
  paid_on = VALUES(paid_on),
  payment_method = VALUES(payment_method),
  status = VALUES(status);

INSERT INTO attendance (id, member_id, attended_at, checked_out_at)
VALUES
  (1, 1, '2026-12-07 17:10:00', '2026-12-07 18:30:00'),
  (2, 2, '2026-12-08 07:15:00', '2026-12-08 08:30:00'),
  (3, 3, '2026-12-08 09:00:00', NULL),
  (4, 4, '2026-12-06 18:00:00', '2026-12-06 19:15:00')
ON DUPLICATE KEY UPDATE
  member_id = VALUES(member_id),
  attended_at = VALUES(attended_at),
  checked_out_at = VALUES(checked_out_at);

INSERT INTO workout_plans (id, member_id, trainer_id, title, details, created_on)
VALUES
  (1, 1, 2, 'Push Pull Legs', 'Three-day hypertrophy split', '2026-11-15'),
  (2, 2, 3, 'Fat Loss Starter', 'Full-body circuit and cardio', '2026-06-01'),
  (3, 3, 1, 'General Fitness', 'Beginner full-body routine', '2026-11-20'),
  (4, 4, 3, 'Mobility & Conditioning', 'Mobility, core, and conditioning', '2026-09-01')
ON DUPLICATE KEY UPDATE
  member_id = VALUES(member_id),
  trainer_id = VALUES(trainer_id),
  title = VALUES(title),
  details = VALUES(details),
  created_on = VALUES(created_on);
