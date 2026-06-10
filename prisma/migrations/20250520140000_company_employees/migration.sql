-- Official company employees (separate from login users)

CREATE TABLE IF NOT EXISTS `company_employees` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `manager_id` INT NOT NULL,
  `user_id` INT NULL,
  `job_listing` VARCHAR(255) NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE INDEX `company_employees_user_id_key` (`user_id`),
  INDEX `company_employees_manager_id_idx` (`manager_id`),
  CONSTRAINT `company_employees_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `company_employee_profiles` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `employee_id` INT NOT NULL,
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
  UNIQUE INDEX `company_employee_profiles_employee_id_key` (`employee_id`),
  CONSTRAINT `company_employee_profiles_employee_id_fkey` FOREIGN KEY (`employee_id`) REFERENCES `company_employees`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Backfill from previously "active" users treated as employees
INSERT INTO `company_employees` (`manager_id`, `user_id`, `job_listing`, `created_at`, `updated_at`)
SELECT `manager_id`, `id`, NULL, NOW(3), NOW(3)
FROM `users`
WHERE `manager_id` IS NOT NULL AND `isActive` = 1
  AND NOT EXISTS (SELECT 1 FROM `company_employees` ce WHERE ce.`user_id` = `users`.`id`);

INSERT INTO `company_employee_profiles` (
  `employee_id`, `last_name`, `first_name`, `email`, `phone`,
  `avatar_base64`, `avatar_mime_type`,
  `address_number`, `address_street`, `address_city`, `address_postal_code`, `address_country`,
  `bank_iban`, `bank_bic`, `situation`, `training_name`, `has_degree`, `notification_prefs`,
  `created_at`, `updated_at`
)
SELECT
  ce.`id`,
  ap.`last_name`, ap.`first_name`, ap.`email`, ap.`phone`,
  ap.`avatar_base64`, ap.`avatar_mime_type`,
  ap.`address_number`, ap.`address_street`, ap.`address_city`, ap.`address_postal_code`, ap.`address_country`,
  ap.`bank_iban`, ap.`bank_bic`, ap.`situation`, ap.`training_name`, ap.`has_degree`, ap.`notification_prefs`,
  ap.`created_at`, ap.`updated_at`
FROM `company_employees` ce
INNER JOIN `agent_profiles` ap ON ap.`user_id` = ce.`user_id`
WHERE NOT EXISTS (
  SELECT 1 FROM `company_employee_profiles` cep WHERE cep.`employee_id` = ce.`id`
);

-- Attendance: add employee_id column and migrate
ALTER TABLE `attendance_records` ADD COLUMN `employee_id` INT NULL AFTER `manager_id`;
UPDATE `attendance_records` ar
INNER JOIN `company_employees` ce ON ce.`user_id` = ar.`user_id`
SET ar.`employee_id` = ce.`id`;
ALTER TABLE `attendance_records` DROP FOREIGN KEY `attendance_records_user_id_fkey`;
ALTER TABLE `attendance_records` DROP INDEX `attendance_records_user_id_date_key`;
ALTER TABLE `attendance_records` DROP COLUMN `user_id`;
ALTER TABLE `attendance_records` MODIFY `employee_id` INT NOT NULL;
ALTER TABLE `attendance_records` ADD UNIQUE INDEX `attendance_records_employee_id_date_key` (`employee_id`, `date`);
ALTER TABLE `attendance_records` ADD CONSTRAINT `attendance_records_employee_id_fkey`
  FOREIGN KEY (`employee_id`) REFERENCES `company_employees`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- Substitutions: employee references
ALTER TABLE `substitutions` ADD COLUMN `absent_employee_id` INT NULL AFTER `manager_id`;
ALTER TABLE `substitutions` ADD COLUMN `substitute_employee_id` INT NULL AFTER `absent_employee_id`;
UPDATE `substitutions` s
INNER JOIN `company_employees` ce ON ce.`user_id` = s.`absent_user_id`
SET s.`absent_employee_id` = ce.`id`;
UPDATE `substitutions` s
INNER JOIN `company_employees` ce ON ce.`user_id` = s.`substitute_user_id`
SET s.`substitute_employee_id` = ce.`id`;
ALTER TABLE `substitutions` DROP FOREIGN KEY `substitutions_absent_user_id_fkey`;
ALTER TABLE `substitutions` DROP FOREIGN KEY `substitutions_substitute_user_id_fkey`;
ALTER TABLE `substitutions` DROP COLUMN `absent_user_id`;
ALTER TABLE `substitutions` DROP COLUMN `substitute_user_id`;
ALTER TABLE `substitutions` MODIFY `absent_employee_id` INT NOT NULL;
ALTER TABLE `substitutions` MODIFY `substitute_employee_id` INT NOT NULL;
ALTER TABLE `substitutions` ADD CONSTRAINT `substitutions_absent_employee_id_fkey`
  FOREIGN KEY (`absent_employee_id`) REFERENCES `company_employees`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE `substitutions` ADD CONSTRAINT `substitutions_substitute_employee_id_fkey`
  FOREIGN KEY (`substitute_employee_id`) REFERENCES `company_employees`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
