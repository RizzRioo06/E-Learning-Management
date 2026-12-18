-- Run with administrative access to the NEW Railway demo MySQL service.
-- Creates an empty demo database only. Does not drop or modify existing data.
-- The backend demo profile creates tables and seeds this database on first start.
CREATE DATABASE IF NOT EXISTS lms_portfolio_demo
    CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
