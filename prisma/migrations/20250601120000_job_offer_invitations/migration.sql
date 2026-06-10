-- Job offer visibility and direct invitations

ALTER TABLE `job_offers`
  ADD COLUMN `visibility` VARCHAR(50) NOT NULL DEFAULT 'public' AFTER `status`;

CREATE TABLE IF NOT EXISTS `job_offer_invitations` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `offer_id` INT NOT NULL,
  `user_id` INT NOT NULL,
  `manager_id` INT NOT NULL,
  `message` TEXT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'pending',
  `bid_id` INT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `responded_at` DATETIME(3) NULL,
  PRIMARY KEY (`id`),
  UNIQUE INDEX `job_offer_invitations_offer_id_user_id_key` (`offer_id`, `user_id`),
  INDEX `job_offer_invitations_manager_id_idx` (`manager_id`),
  INDEX `job_offer_invitations_user_id_status_idx` (`user_id`, `status`),
  CONSTRAINT `job_offer_invitations_offer_id_fkey` FOREIGN KEY (`offer_id`) REFERENCES `job_offers`(`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `job_offer_invitations_user_id_fkey` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
