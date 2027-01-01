DROP INDEX `tiers_offer_position_unique`;--> statement-breakpoint
CREATE UNIQUE INDEX `tiers_offer_position_unique` ON `tiers` (`offer_id`,`position`) WHERE "tiers"."deleted_at" is null;