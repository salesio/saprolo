-- SAPROLO MySQL schema (MySQL 8+ / MariaDB 10.5+)
-- All timestamps are stored in UTC (the app sets time_zone = '+00:00').

CREATE TABLE IF NOT EXISTS settings (
  `key` VARCHAR(100) NOT NULL,
  `value` LONGTEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(190) NOT NULL,
  `name` VARCHAR(190) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` VARCHAR(30) NOT NULL DEFAULT 'admin',
  `active` TINYINT NOT NULL DEFAULT 1,
  `last_login` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  `id` CHAR(64) NOT NULL,
  `user_id` INT NOT NULL,
  `expires_at` BIGINT NOT NULL,
  `csrf_token` VARCHAR(128) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sessions_user` (`user_id`),
  KEY `idx_sessions_expires` (`expires_at`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quotes (
  `id` INT NOT NULL AUTO_INCREMENT,
  `reference` VARCHAR(60) NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'received',
  `service_option` VARCHAR(20) NOT NULL,
  `shipment_type` VARCHAR(20) NOT NULL,
  `company` VARCHAR(200) NULL,
  `contact_name` VARCHAR(160) NOT NULL,
  `contact_phone` VARCHAR(60) NOT NULL,
  `contact_email` VARCHAR(190) NOT NULL,
  `collection_address` VARCHAR(400) NULL,
  `collection_city` VARCHAR(160) NULL,
  `collection_date` VARCHAR(30) NULL,
  `access_instructions` TEXT NULL,
  `warehouse` VARCHAR(160) NOT NULL,
  `destination` VARCHAR(160) NOT NULL,
  `destination_delivery` VARCHAR(160) NULL,
  `delivery_address` VARCHAR(400) NULL,
  `delivery_city` VARCHAR(160) NULL,
  `delivery_contact` VARCHAR(160) NULL,
  `delivery_phone` VARCHAR(60) NULL,
  `delivery_notes` TEXT NULL,
  `goods_description` TEXT NOT NULL,
  `qty` INT NULL,
  `length_cm` DOUBLE NULL,
  `width_cm` DOUBLE NULL,
  `height_cm` DOUBLE NULL,
  `weight_kg` DOUBLE NULL,
  `declared_value` DOUBLE NULL,
  `tons` DOUBLE NULL,
  `load_type` VARCHAR(120) NULL,
  `loading_required` TINYINT NOT NULL DEFAULT 0,
  `offloading_required` TINYINT NOT NULL DEFAULT 0,
  `special_handling` TEXT NULL,
  `express` TINYINT NOT NULL DEFAULT 0,
  `fragile` TINYINT NOT NULL DEFAULT 0,
  `insurance` TINYINT NOT NULL DEFAULT 0,
  `route_km` DOUBLE NULL,
  `collection_km` DOUBLE NULL,
  `chargeable_weight` DOUBLE NULL,
  `estimate_total` DOUBLE NULL,
  `estimate_currency` VARCHAR(10) NOT NULL DEFAULT 'ZAR',
  `estimate_breakdown` LONGTEXT NULL,
  `quoted_amount` DOUBLE NULL,
  `admin_notes` MEDIUMTEXT NULL,
  `customer_id` INT NULL,
  `assigned_to` INT NULL,
  `priority` VARCHAR(20) NOT NULL DEFAULT 'normal',
  `due_at` VARCHAR(30) NULL,
  `accepted_at` DATETIME NULL,
  `declined_at` DATETIME NULL,
  `valid_until` VARCHAR(30) NULL,
  `payment_status` VARCHAR(30) NOT NULL DEFAULT 'unpaid',
  `deposit_amount` DOUBLE NULL,
  `quote_lines` LONGTEXT NULL,
  `quote_version` INT NOT NULL DEFAULT 0,
  `accept_token` VARCHAR(100) NULL,
  `sent_at` DATETIME NULL,
  `accepted_by` VARCHAR(190) NULL,
  `decline_reason` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_quotes_reference` (`reference`),
  KEY `idx_quotes_status` (`status`),
  KEY `idx_quotes_created` (`created_at`),
  KEY `idx_quotes_customer` (`customer_id`),
  KEY `idx_quotes_accept_token` (`accept_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quote_events (
  `id` INT NOT NULL AUTO_INCREMENT,
  `quote_id` INT NOT NULL,
  `status` VARCHAR(40) NULL,
  `note` TEXT NULL,
  `created_by` VARCHAR(190) NULL,
  `visibility` VARCHAR(20) NULL DEFAULT 'customer',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_quote_events_quote` (`quote_id`),
  CONSTRAINT `fk_quote_events_quote` FOREIGN KEY (`quote_id`) REFERENCES `quotes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS documents (
  `id` INT NOT NULL AUTO_INCREMENT,
  `quote_id` INT NOT NULL,
  `kind` VARCHAR(40) NOT NULL,
  `filename` VARCHAR(255) NOT NULL,
  `stored_name` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(150) NULL,
  `size_bytes` BIGINT NULL,
  `uploaded_by` VARCHAR(190) NULL,
  `visibility` VARCHAR(20) NULL DEFAULT 'internal',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_documents_quote` (`quote_id`),
  CONSTRAINT `fk_documents_quote` FOREIGN KEY (`quote_id`) REFERENCES `quotes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS customers (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(190) NOT NULL,
  `company` VARCHAR(190) NULL,
  `email` VARCHAR(190) NULL,
  `phone` VARCHAR(60) NULL,
  `address` VARCHAR(400) NULL,
  `city` VARCHAR(160) NULL,
  `notes` MEDIUMTEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_customers_email` (`email`),
  KEY `idx_customers_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quote_versions (
  `id` INT NOT NULL AUTO_INCREMENT,
  `quote_id` INT NOT NULL,
  `version` INT NOT NULL,
  `lines` LONGTEXT NOT NULL,
  `subtotal` DOUBLE NOT NULL DEFAULT 0,
  `total` DOUBLE NOT NULL DEFAULT 0,
  `note` TEXT NULL,
  `created_by` VARCHAR(190) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_quote_versions_quote` (`quote_id`),
  CONSTRAINT `fk_quote_versions_quote` FOREIGN KEY (`quote_id`) REFERENCES `quotes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_log (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `actor_id` INT NULL,
  `actor` VARCHAR(190) NULL,
  `action` VARCHAR(80) NOT NULL,
  `entity` VARCHAR(60) NULL,
  `entity_id` VARCHAR(80) NULL,
  `details` MEDIUMTEXT NULL,
  `ip` VARCHAR(64) NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS shipments (
  `id` INT NOT NULL AUTO_INCREMENT,
  `quote_id` INT NOT NULL,
  `status` VARCHAR(40) NOT NULL DEFAULT 'pending',
  `vehicle_id` INT NULL,
  `driver_id` INT NULL,
  `seal_no` VARCHAR(120) NULL,
  `storage_location` VARCHAR(160) NULL,
  `received_weight_kg` DOUBLE NULL,
  `received_dimensions` VARCHAR(160) NULL,
  `discrepancy_note` TEXT NULL,
  `dispatched_at` DATETIME NULL,
  `delivered_at` DATETIME NULL,
  `pod_receiver` VARCHAR(190) NULL,
  `pod_signature` VARCHAR(190) NULL,
  `pod_notes` TEXT NULL,
  `exception_reason` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_shipments_quote` (`quote_id`),
  CONSTRAINT `fk_shipments_quote` FOREIGN KEY (`quote_id`) REFERENCES `quotes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jobs (
  `id` INT NOT NULL AUTO_INCREMENT,
  `quote_id` INT NOT NULL,
  `shipment_id` INT NULL,
  `type` VARCHAR(30) NOT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'pending',
  `scheduled_date` VARCHAR(30) NULL,
  `window` VARCHAR(80) NULL,
  `address` VARCHAR(400) NULL,
  `city` VARCHAR(160) NULL,
  `contact` VARCHAR(190) NULL,
  `phone` VARCHAR(60) NULL,
  `driver_id` INT NULL,
  `vehicle_id` INT NULL,
  `notes` TEXT NULL,
  `completed_at` DATETIME NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_jobs_quote` (`quote_id`),
  KEY `idx_jobs_shipment` (`shipment_id`),
  CONSTRAINT `fk_jobs_quote` FOREIGN KEY (`quote_id`) REFERENCES `quotes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS vehicles (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(160) NOT NULL,
  `plate` VARCHAR(60) NULL,
  `type` VARCHAR(80) NULL,
  `capacity_tons` DOUBLE NULL,
  `active` TINYINT NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS drivers (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(60) NULL,
  `license` VARCHAR(80) NULL,
  `active` TINYINT NOT NULL DEFAULT 1,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notifications (
  `id` INT NOT NULL AUTO_INCREMENT,
  `quote_id` INT NULL,
  `channel` VARCHAR(20) NOT NULL DEFAULT 'email',
  `template` VARCHAR(60) NOT NULL,
  `recipient` VARCHAR(190) NULL,
  `subject` VARCHAR(500) NULL,
  `body` MEDIUMTEXT NULL,
  `status` VARCHAR(30) NOT NULL DEFAULT 'queued',
  `error` TEXT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `sent_at` DATETIME NULL,
  PRIMARY KEY (`id`),
  KEY `idx_notifications_quote` (`quote_id`),
  CONSTRAINT `fk_notifications_quote` FOREIGN KEY (`quote_id`) REFERENCES `quotes` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS rate_limits (
  `bucket` VARCHAR(40) NOT NULL,
  `ip` VARCHAR(64) NOT NULL,
  `count` INT NOT NULL DEFAULT 0,
  `window_start` BIGINT NOT NULL,
  PRIMARY KEY (`bucket`, `ip`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
