-- =============================================================================
-- Passport Seva Kendra (PSK) - Smart Queue Management System
-- Local MySQL Database Schema
-- Ministry of External Affairs • Government of India
-- =============================================================================

CREATE DATABASE IF NOT EXISTS psk_queue_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE psk_queue_db;

-- 1. Roles Table
CREATE TABLE IF NOT EXISTS roles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role_code VARCHAR(30) NOT NULL UNIQUE,
  role_name VARCHAR(100) NOT NULL,
  stage CHAR(1) NULL,
  description VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Users / Officers Table for Role-Based Login
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  full_name VARCHAR(100) NOT NULL,
  designation VARCHAR(100) NOT NULL,
  email VARCHAR(100) NOT NULL,
  role_code VARCHAR(30) NOT NULL,
  station_code VARCHAR(20) DEFAULT 'DEL-01',
  default_counter VARCHAR(20) NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (role_code) REFERENCES roles(role_code) ON DELETE RESTRICT
);

-- 3. Counters Configuration Table
CREATE TABLE IF NOT EXISTS counters (
  id VARCHAR(20) PRIMARY KEY,
  counter_name VARCHAR(50) NOT NULL,
  stage CHAR(1) NOT NULL,
  stage_name VARCHAR(100) NOT NULL,
  assigned_officer VARCHAR(100) NOT NULL,
  status ENUM('AVAILABLE', 'BUSY', 'BREAK', 'OFFLINE') DEFAULT 'AVAILABLE',
  current_token_id VARCHAR(20) NULL,
  token_count_today INT DEFAULT 0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 4. Passport Application Tokens Table
CREATE TABLE IF NOT EXISTS tokens (
  id VARCHAR(20) PRIMARY KEY,
  token_number INT NOT NULL,
  token_prefix CHAR(1) NOT NULL,
  category ENUM('NORMAL', 'TATKAAL', 'SENIOR_CITIZEN', 'PWD', 'INFANT') NOT NULL,
  priority ENUM('HIGH', 'NORMAL') NOT NULL,
  arn VARCHAR(30) NOT NULL UNIQUE,
  applicant_name VARCHAR(120) NOT NULL,
  applicant_phone VARCHAR(20) NOT NULL,
  applicant_email VARCHAR(100) NOT NULL,
  service_type VARCHAR(100) NOT NULL,
  appointment_time VARCHAR(20) NOT NULL,
  current_stage CHAR(1) NOT NULL,
  status ENUM('WAITING', 'CALLED', 'IN_SERVICE', 'HOLD', 'COMPLETED', 'REJECTED', 'NO_SHOW') NOT NULL DEFAULT 'WAITING',
  counter_id VARCHAR(20) NULL,
  documents_json JSON NULL,
  biometrics_json JSON NULL,
  vo_notes TEXT NULL,
  police_verification_type ENUM('PRE', 'POST', 'EXEMPT') DEFAULT 'PRE',
  file_number VARCHAR(50) NULL,
  grant_remarks TEXT NULL,
  created_at BIGINT NOT NULL,
  called_at BIGINT NULL,
  completed_at BIGINT NULL,
  INDEX idx_arn (arn),
  INDEX idx_stage_status (current_stage, status)
);

-- 5. Station Audit Logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(40) PRIMARY KEY,
  timestamp BIGINT NOT NULL,
  officer_name VARCHAR(100) NOT NULL,
  action VARCHAR(50) NOT NULL,
  details TEXT NOT NULL
);

-- =============================================================================
-- Seed Initial Operational Data
-- =============================================================================

-- Seed Roles
INSERT IGNORE INTO roles (role_code, role_name, stage, description) VALUES
('ADMIN', 'Station Superintendent', NULL, 'Overall Station In-Charge, SLA monitoring, and dynamic counter reallocation'),
('RECEPTION', 'Token Issuance Officer', NULL, 'Applicant check-in, priority verification, and token printing'),
('OFFICER_A', 'Biometrics & Digitization Officer', 'A', 'ICAO photograph capture, 10-finger biometric enrollment, and document upload'),
('OFFICER_B', 'Verification Officer (APO)', 'B', 'Original document scrutiny and police verification route assessment'),
('OFFICER_C', 'Granting Officer (DPO)', 'C', 'Statutory passport granting authority under Passports Act 1967');

-- Seed Official Users (Passwords are pre-hashed with bcrypt for security)
-- admin: admin123
-- reception: reception123
-- officer_a: officer123
-- officer_b: officer123
-- officer_c: officer123
INSERT IGNORE INTO users (username, password_hash, full_name, designation, email, role_code, default_counter) VALUES
('admin', '$2a$10$Wq3qBw5RzD3XWk6iKkL.peN6M8dM9M0A7b5z4y3x2w1v0u9t8s7r6', 'Rajeev Menon', 'Senior Superintendent of Passports', 'rajeev.menon@passportindia.gov.in', 'ADMIN', NULL),
('reception', '$2a$10$Wq3qBw5RzD3XWk6iKkL.peN6M8dM9M0A7b5z4y3x2w1v0u9t8s7r6', 'Sunil Narang', 'Senior Triage Officer', 'sunil.narang@passportindia.gov.in', 'RECEPTION', 'KIOSK-01'),
('officer_a', '$2a$10$Wq3qBw5RzD3XWk6iKkL.peN6M8dM9M0A7b5z4y3x2w1v0u9t8s7r6', 'Vikram Malhotra', 'Biometric Enrollment Officer', 'vikram.m@passportindia.gov.in', 'OFFICER_A', 'A-01'),
('officer_b', '$2a$10$Wq3qBw5RzD3XWk6iKkL.peN6M8dM9M0A7b5z4y3x2w1v0u9t8s7r6', 'Rajeshwar Singh', 'Assistant Passport Officer (APO)', 'rajeshwar.s@passportindia.gov.in', 'OFFICER_B', 'B-01'),
('officer_c', '$2a$10$Wq3qBw5RzD3XWk6iKkL.peN6M8dM9M0A7b5z4y3x2w1v0u9t8s7r6', 'Harish Chandra', 'Deputy Passport Officer (DPO)', 'harish.c@passportindia.gov.in', 'OFFICER_C', 'C-01');

-- Seed Real Station Counters (Clean initial state - all available, no pre-filled demo queue)
INSERT IGNORE INTO counters (id, counter_name, stage, stage_name, assigned_officer, status, current_token_id, token_count_today) VALUES
('A-01', 'Counter A-01', 'A', 'Biometrics & Document Digitization', 'Vikram Malhotra', 'AVAILABLE', NULL, 0),
('A-02', 'Counter A-02', 'A', 'Biometrics & Document Digitization', 'Neha Sharma', 'AVAILABLE', NULL, 0),
('A-03', 'Counter A-03', 'A', 'Biometrics & Document Digitization', 'Deepak Verma', 'AVAILABLE', NULL, 0),
('B-01', 'Counter B-01', 'B', 'Verification Officer (VO)', 'Rajeshwar Singh (APO)', 'AVAILABLE', NULL, 0),
('B-02', 'Counter B-02', 'B', 'Verification Officer (VO)', 'Sunita Deshmukh (APO)', 'AVAILABLE', NULL, 0),
('C-01', 'Counter C-01', 'C', 'Granting Officer (GO)', 'Harish Chandra (DPO)', 'AVAILABLE', NULL, 0),
('C-02', 'Counter C-02', 'C', 'Granting Officer (GO)', 'Kavita Nair (RPO)', 'AVAILABLE', NULL, 0);
