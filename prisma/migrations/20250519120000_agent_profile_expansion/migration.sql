-- Expand agent personal information storage and add attachment registry.

CREATE TABLE IF NOT EXISTS `agent_profiles` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `last_name` VARCHAR(255) NULL,
  `first_name` VARCHAR(255) NULL,
  `email` VARCHAR(255) NULL,
  `phone` VARCHAR(50) NULL,
  `avatar_base64` LONGTEXT NULL,
  `avatar_mime_type` VARCHAR(100) NULL,
  `address_number` VARCHAR(50) NULL,
  `address_street` VARCHAR(255) NULL,
  `address_city` VARCHAR(255) NULL,
  `address_postal_code` VARCHAR(20) NULL,
  `address_country` VARCHAR(100) NULL,
  `bank_iban` VARCHAR(64) NULL,
  `bank_bic` VARCHAR(32) NULL,
  `situation` VARCHAR(100) NULL DEFAULT 'temporary_worker',
  `training_name` VARCHAR(255) NULL,
  `has_degree` BOOLEAN NULL DEFAULT true,
  `notification_prefs` JSON NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `agent_profiles_user_id_key` (`user_id`),
  CONSTRAINT `agent_profiles_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `agent_profile_attachments` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `user_id` INT NOT NULL,
  `category` VARCHAR(50) NOT NULL,
  `file_name` VARCHAR(255) NOT NULL,
  `mime_type` VARCHAR(100) NOT NULL,
  `content_base64` LONGTEXT NOT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `agent_profile_attachments_user_id_category_key` (`user_id`, `category`),
  INDEX `agent_profile_attachments_user_id_idx` (`user_id`),
  CONSTRAINT `agent_profile_attachments_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
