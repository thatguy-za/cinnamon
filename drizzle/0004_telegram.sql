ALTER TABLE `users` ADD `telegram_id` integer;--> statement-breakpoint
CREATE UNIQUE INDEX `users_telegram_id_unique` ON `users` (`telegram_id`);