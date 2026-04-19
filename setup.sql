-- Student ID System Database Setup
-- Run this file in MySQL to create the database and table

CREATE DATABASE IF NOT EXISTS student_id_system;
USE student_id_system;

CREATE TABLE IF NOT EXISTS students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id VARCHAR(50) UNIQUE NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  middle_name VARCHAR(100) DEFAULT '',
  middle_initial VARCHAR(5) DEFAULT '',
  full_name VARCHAR(300) DEFAULT '',
  course VARCHAR(100) DEFAULT '',
  section VARCHAR(50) DEFAULT '',
  guardian VARCHAR(200) DEFAULT '',
  contact_number VARCHAR(20) DEFAULT '',
  address TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
