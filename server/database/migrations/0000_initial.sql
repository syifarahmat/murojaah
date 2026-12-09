CREATE TABLE `game_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`player_id` text NOT NULL,
	`surah_number` integer NOT NULL,
	`surah_name_latin` text NOT NULL,
	`mode` text NOT NULL,
	`level` integer NOT NULL,
	`word_count` integer NOT NULL,
	`correct_count` integer NOT NULL,
	`wrong_count` integer NOT NULL,
	`hint_count` integer NOT NULL,
	`score` integer NOT NULL,
	`maximum_combo` integer NOT NULL,
	`perfect_ayah_count` integer NOT NULL,
	`stars_earned` integer NOT NULL,
	`stars_awarded` integer NOT NULL,
	`play_duration` integer DEFAULT 0 NOT NULL,
	`is_completed` integer NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `game_sessions_player_id_idx` ON `game_sessions` (`player_id`);--> statement-breakpoint
CREATE TABLE `player_cards` (
	`id` text PRIMARY KEY NOT NULL,
	`player_id` text NOT NULL,
	`card_key` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `player_cards_player_card_idx` ON `player_cards` (`player_id`,`card_key`);--> statement-breakpoint
CREATE TABLE `players` (
	`id` text PRIMARY KEY NOT NULL,
	`device_token` text NOT NULL,
	`email` text NOT NULL,
	`password_hash` text NOT NULL,
	`is_administrator` integer DEFAULT false NOT NULL,
	`stars` integer DEFAULT 0 NOT NULL,
	`lifetime_stars` integer DEFAULT 0 NOT NULL,
	`lives` integer DEFAULT 5 NOT NULL,
	`streak_count` integer DEFAULT 0 NOT NULL,
	`last_played_date` text,
	`life_safety_net_date` text,
	`streak_freeze_count` integer DEFAULT 0 NOT NULL,
	`extra_hint_count` integer DEFAULT 0 NOT NULL,
	`bot_color` text DEFAULT '#10b981' NOT NULL,
	`headwear` text DEFAULT 'Tanpa' NOT NULL,
	`is_sound_effects_enabled` integer DEFAULT true NOT NULL,
	`is_word_audio_enabled` integer DEFAULT true NOT NULL,
	`reminders` text DEFAULT '{"05:30":false,"12:30":false,"15:30":false,"18:30":true}' NOT NULL,
	`owned_items` text DEFAULT '[]' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `players_device_token_unique` ON `players` (`device_token`);--> statement-breakpoint
CREATE UNIQUE INDEX `players_email_unique` ON `players` (`email`);--> statement-breakpoint
CREATE TABLE `session_progress` (
	`id` text PRIMARY KEY NOT NULL,
	`player_id` text NOT NULL,
	`surah_number` integer NOT NULL,
	`mode` text NOT NULL,
	`level` integer NOT NULL,
	`starting_lives` integer NOT NULL,
	`hint_allowance` integer NOT NULL,
	`play_duration` integer DEFAULT 0 NOT NULL,
	`events` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `session_progress_player_surah_mode_level_idx` ON `session_progress` (`player_id`,`surah_number`,`mode`,`level`);--> statement-breakpoint
CREATE TABLE `shop_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`player_id` text NOT NULL,
	`product_key` text NOT NULL,
	`description` text NOT NULL,
	`kind` text NOT NULL,
	`star_amount` integer NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`player_id`) REFERENCES `players`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `shop_transactions_player_id_idx` ON `shop_transactions` (`player_id`);