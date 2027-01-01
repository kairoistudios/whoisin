CREATE TABLE `admin_change_events` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`previous_admin_membership_id` text,
	`new_admin_membership_id` text NOT NULL,
	`changed_by` text NOT NULL,
	`reason` text,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`previous_admin_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`new_admin_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`changed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_change_events_community_id_idx` ON `admin_change_events` (`community_id`);--> statement-breakpoint
CREATE TABLE `admin_concerns` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`raised_by_membership_id` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'open' NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`raised_by_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "admin_concerns_status" CHECK("admin_concerns"."status" in ('open', 'reviewed', 'closed'))
);
--> statement-breakpoint
CREATE INDEX `admin_concerns_community_id_idx` ON `admin_concerns` (`community_id`);--> statement-breakpoint
CREATE TABLE `announcements` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`author_membership_id` text NOT NULL,
	`title` text NOT NULL,
	`body` text NOT NULL,
	`published_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `announcements_community_id_idx` ON `announcements` (`community_id`);--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor_user_id` text,
	`community_id` text,
	`action` text NOT NULL,
	`resource_type` text NOT NULL,
	`resource_id` text NOT NULL,
	`metadata` text,
	`ip` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`actor_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `audit_logs_community_id_idx` ON `audit_logs` (`community_id`);--> statement-breakpoint
CREATE INDEX `audit_logs_resource_idx` ON `audit_logs` (`resource_type`,`resource_id`);--> statement-breakpoint
CREATE TABLE `cancellations` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`commitment_id` text NOT NULL,
	`requested_by_membership_id` text NOT NULL,
	`effective_date` text NOT NULL,
	`impact_summary` text NOT NULL,
	`acknowledgement_required` integer NOT NULL,
	`acknowledged_at` text,
	`confirmed_at` text,
	`status` text DEFAULT 'previewed' NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`commitment_id`) REFERENCES `commitments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`requested_by_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "cancellations_status" CHECK("cancellations"."status" in ('previewed', 'confirmed', 'effective', 'withdrawn'))
);
--> statement-breakpoint
CREATE INDEX `cancellations_community_id_idx` ON `cancellations` (`community_id`);--> statement-breakpoint
CREATE INDEX `cancellations_commitment_id_idx` ON `cancellations` (`commitment_id`);--> statement-breakpoint
CREATE TABLE `categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`kind` text NOT NULL,
	`model` text NOT NULL,
	`config` text NOT NULL,
	`review_status` text DEFAULT 'pending' NOT NULL,
	`created_by` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "categories_kind" CHECK("categories"."kind" in ('recurring', 'one_time', 'subscription')),
	CONSTRAINT "categories_model" CHECK("categories"."model" in ('service', 'project')),
	CONSTRAINT "categories_review_status" CHECK("categories"."review_status" in ('pending', 'approved', 'rejected'))
);
--> statement-breakpoint
CREATE TABLE `commitments` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`offer_id` text NOT NULL,
	`household_id` text NOT NULL,
	`created_by_membership_id` text NOT NULL,
	`kind` text NOT NULL,
	`target_tier_id` text,
	`status` text NOT NULL,
	`start_date` text,
	`existing_contract_check_id` text NOT NULL,
	`locked_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`target_tier_id`) REFERENCES `tiers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`existing_contract_check_id`) REFERENCES `existing_contract_checks`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "commitments_kind" CHECK("commitments"."kind" in ('soft', 'hard')),
	CONSTRAINT "commitments_status" CHECK("commitments"."status" in ('open', 'locked', 'canceled', 'withdrawn')),
	CONSTRAINT "commitments_kind_status" CHECK((
        ("commitments"."kind" = 'hard' and "commitments"."status" in ('locked', 'canceled'))
        or
        ("commitments"."kind" = 'soft' and "commitments"."status" in ('open', 'locked', 'canceled', 'withdrawn'))
      ))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `commitments_offer_household_unique` ON `commitments` (`offer_id`,`household_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `commitments_existing_contract_check_unique` ON `commitments` (`existing_contract_check_id`);--> statement-breakpoint
CREATE INDEX `commitments_community_id_idx` ON `commitments` (`community_id`);--> statement-breakpoint
CREATE INDEX `commitments_offer_status_idx` ON `commitments` (`offer_id`,`status`);--> statement-breakpoint
CREATE TABLE `communities` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`status` text NOT NULL,
	`invite_token_hash` text NOT NULL,
	`current_admin_membership_id` text,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`current_admin_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "communities_status" CHECK("communities"."status" in ('requested', 'active', 'archived'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `communities_slug_unique` ON `communities` (`slug`);--> statement-breakpoint
CREATE INDEX `communities_created_by_idx` ON `communities` (`created_by`);--> statement-breakpoint
CREATE TABLE `contract_templates` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text,
	`vendor_id` text,
	`version` integer NOT NULL,
	`body_r2_key` text NOT NULL,
	`sha256` text NOT NULL,
	`legal_review_status` text DEFAULT 'not_reviewed' NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "contract_templates_version" CHECK("contract_templates"."version" >= 1),
	CONSTRAINT "contract_templates_legal_review_status" CHECK("contract_templates"."legal_review_status" in ('not_reviewed', 'reviewed'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `contract_templates_scope_version_unique` ON `contract_templates` (`category_id`,`vendor_id`,`version`);--> statement-breakpoint
CREATE TABLE `contracts` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`commitment_id` text NOT NULL,
	`homeowner_membership_id` text NOT NULL,
	`vendor_id` text NOT NULL,
	`offer_id` text NOT NULL,
	`tier_schedule_offer_id` text NOT NULL,
	`template_id` text NOT NULL,
	`template_version` integer NOT NULL,
	`pdf_r2_key` text NOT NULL,
	`sha256` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`commitment_id`) REFERENCES `commitments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`homeowner_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tier_schedule_offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`template_id`) REFERENCES `contract_templates`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "contracts_status" CHECK("contracts"."status" in ('draft', 'awaiting_signature', 'signed', 'void', 'ended')),
	CONSTRAINT "contracts_tier_schedule_matches_offer" CHECK("contracts"."tier_schedule_offer_id" = "contracts"."offer_id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX `contracts_commitment_id_unique` ON `contracts` (`commitment_id`);--> statement-breakpoint
CREATE INDEX `contracts_community_id_idx` ON `contracts` (`community_id`);--> statement-breakpoint
CREATE TABLE `existing_contract_checks` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`offer_id` text NOT NULL,
	`household_id` text NOT NULL,
	`method` text NOT NULL,
	`upload_r2_key` text,
	`upload_sha256` text,
	`answers` text,
	`has_existing_contract` integer,
	`existing_contract_end_date` text,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "existing_contract_checks_method" CHECK("existing_contract_checks"."method" in ('upload', 'questionnaire'))
);
--> statement-breakpoint
CREATE INDEX `existing_contract_checks_community_id_idx` ON `existing_contract_checks` (`community_id`);--> statement-breakpoint
CREATE INDEX `existing_contract_checks_offer_household_idx` ON `existing_contract_checks` (`offer_id`,`household_id`);--> statement-breakpoint
CREATE TABLE `households` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`normalized_address` text NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `households_community_address_unique` ON `households` (`community_id`,`normalized_address`);--> statement-breakpoint
CREATE INDEX `households_community_id_idx` ON `households` (`community_id`);--> statement-breakpoint
CREATE TABLE `memberships` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`user_id` text NOT NULL,
	`household_id` text,
	`role` text NOT NULL,
	`status` text NOT NULL,
	`approval_source` text,
	`matched_resident_record_id` text,
	`financial_implications_agreed_at` text,
	`financial_implications_version` text,
	`decided_by` text,
	`decided_at` text,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`household_id`) REFERENCES `households`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`matched_resident_record_id`) REFERENCES `resident_records`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`decided_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "memberships_role" CHECK("memberships"."role" in ('homeowner', 'admin')),
	CONSTRAINT "memberships_status" CHECK("memberships"."status" in ('pending', 'approved', 'rejected')),
	CONSTRAINT "memberships_approval_source" CHECK("memberships"."approval_source" is null or "memberships"."approval_source" in ('auto_match', 'admin'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `memberships_community_user_unique` ON `memberships` (`community_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `memberships_community_id_idx` ON `memberships` (`community_id`);--> statement-breakpoint
CREATE INDEX `memberships_household_id_idx` ON `memberships` (`household_id`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text,
	`recipient_user_id` text NOT NULL,
	`event` text NOT NULL,
	`payload` text NOT NULL,
	`channel` text NOT NULL,
	`read_at` text,
	`email_status` text,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recipient_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "notifications_channel" CHECK("notifications"."channel" in ('in_app', 'email')),
	CONSTRAINT "notifications_email_status" CHECK("notifications"."email_status" is null or "notifications"."email_status" in ('queued', 'sent', 'failed'))
);
--> statement-breakpoint
CREATE INDEX `notifications_recipient_user_id_idx` ON `notifications` (`recipient_user_id`);--> statement-breakpoint
CREATE INDEX `notifications_community_id_idx` ON `notifications` (`community_id`);--> statement-breakpoint
CREATE TABLE `offer_discussion_posts` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`offer_id` text NOT NULL,
	`author_membership_id` text NOT NULL,
	`body` text NOT NULL,
	`status` text DEFAULT 'visible' NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "offer_discussion_posts_status" CHECK("offer_discussion_posts"."status" in ('visible', 'hidden'))
);
--> statement-breakpoint
CREATE INDEX `offer_discussion_posts_community_id_idx` ON `offer_discussion_posts` (`community_id`);--> statement-breakpoint
CREATE INDEX `offer_discussion_posts_offer_id_idx` ON `offer_discussion_posts` (`offer_id`);--> statement-breakpoint
CREATE TABLE `offers` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`category_id` text NOT NULL,
	`vendor_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`commitment_modes` text NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`fee_config` text NOT NULL,
	`contract_template_id` text NOT NULL,
	`posted_by_membership_id` text,
	`opens_at` text,
	`closes_at` text,
	`withdrawn_at` text,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`contract_template_id`) REFERENCES `contract_templates`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`posted_by_membership_id`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "offers_commitment_modes" CHECK("offers"."commitment_modes" in ('soft', 'hard', 'both')),
	CONSTRAINT "offers_status" CHECK("offers"."status" in ('draft', 'open', 'withdrawn', 'closed'))
);
--> statement-breakpoint
CREATE INDEX `offers_community_id_idx` ON `offers` (`community_id`);--> statement-breakpoint
CREATE INDEX `offers_vendor_id_idx` ON `offers` (`vendor_id`);--> statement-breakpoint
CREATE TABLE `payment_records` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`contract_id` text NOT NULL,
	`period_start` text NOT NULL,
	`period_end` text,
	`amount_cents` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`tier_snapshot_id` text NOT NULL,
	`method_note` text,
	`recorded_by_user_id` text NOT NULL,
	`recorded_at` text NOT NULL,
	`homeowner_confirmed_at` text,
	`source` text NOT NULL,
	`stripe_ref` text,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tier_snapshot_id`) REFERENCES `tier_snapshots`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`recorded_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "payment_records_amount_cents" CHECK("payment_records"."amount_cents" >= 0),
	CONSTRAINT "payment_records_currency" CHECK(length("payment_records"."currency") = 3),
	CONSTRAINT "payment_records_source" CHECK("payment_records"."source" in ('manual_offplatform', 'stripe'))
);
--> statement-breakpoint
CREATE INDEX `payment_records_community_id_idx` ON `payment_records` (`community_id`);--> statement-breakpoint
CREATE INDEX `payment_records_contract_period_idx` ON `payment_records` (`contract_id`,`period_start`);--> statement-breakpoint
CREATE TABLE `resident_imports` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`r2_key` text NOT NULL,
	`row_count` integer NOT NULL,
	`source_note` text NOT NULL,
	`consent_status` text DEFAULT 'not_verified' NOT NULL,
	`imported_by` text NOT NULL,
	`imported_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`imported_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "resident_imports_consent_status" CHECK("resident_imports"."consent_status" in ('not_verified', 'board_consent_recorded')),
	CONSTRAINT "resident_imports_row_count" CHECK("resident_imports"."row_count" >= 0)
);
--> statement-breakpoint
CREATE INDEX `resident_imports_community_id_idx` ON `resident_imports` (`community_id`);--> statement-breakpoint
CREATE TABLE `resident_records` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`import_id` text NOT NULL,
	`normalized_name` text NOT NULL,
	`normalized_address` text NOT NULL,
	`normalized_email` text,
	`raw_r2_key` text NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`import_id`) REFERENCES `resident_imports`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `resident_records_community_id_idx` ON `resident_records` (`community_id`);--> statement-breakpoint
CREATE INDEX `resident_records_import_id_idx` ON `resident_records` (`import_id`);--> statement-breakpoint
CREATE INDEX `resident_records_match_idx` ON `resident_records` (`community_id`,`normalized_name`,`normalized_address`,`normalized_email`);--> statement-breakpoint
CREATE TABLE `signature_records` (
	`id` text PRIMARY KEY NOT NULL,
	`contract_id` text NOT NULL,
	`signer_role` text NOT NULL,
	`signer_user_id` text NOT NULL,
	`signer_email` text NOT NULL,
	`consent_text_version` text NOT NULL,
	`consent_checked_at` text NOT NULL,
	`contract_sha256` text NOT NULL,
	`signed_at` text NOT NULL,
	`ip` text NOT NULL,
	`user_agent` text NOT NULL,
	`provider` text NOT NULL,
	`provider_ref` text,
	FOREIGN KEY (`contract_id`) REFERENCES `contracts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`signer_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "signature_records_signer_role" CHECK("signature_records"."signer_role" in ('homeowner', 'vendor')),
	CONSTRAINT "signature_records_provider" CHECK("signature_records"."provider" in ('in_house', 'dropbox_sign')),
	CONSTRAINT "signature_records_signer_email_lowercase" CHECK("signature_records"."signer_email" = lower("signature_records"."signer_email"))
);
--> statement-breakpoint
CREATE INDEX `signature_records_contract_id_idx` ON `signature_records` (`contract_id`);--> statement-breakpoint
CREATE TABLE `tier_snapshots` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`offer_id` text NOT NULL,
	`tier_id` text NOT NULL,
	`locked_household_count` integer NOT NULL,
	`reason` text NOT NULL,
	`caused_by_commitment_id` text,
	`effective_from` text NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`tier_id`) REFERENCES `tiers`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`caused_by_commitment_id`) REFERENCES `commitments`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "tier_snapshots_locked_household_count" CHECK("tier_snapshots"."locked_household_count" >= 0),
	CONSTRAINT "tier_snapshots_reason" CHECK("tier_snapshots"."reason" in ('commitment_locked', 'commitment_canceled', 'offer_withdrawn', 'manual'))
);
--> statement-breakpoint
CREATE INDEX `tier_snapshots_offer_effective_idx` ON `tier_snapshots` (`offer_id`,`effective_from`);--> statement-breakpoint
CREATE INDEX `tier_snapshots_community_id_idx` ON `tier_snapshots` (`community_id`);--> statement-breakpoint
CREATE TABLE `tiers` (
	`id` text PRIMARY KEY NOT NULL,
	`offer_id` text NOT NULL,
	`position` integer NOT NULL,
	`min_households` integer NOT NULL,
	`max_households` integer,
	`price_cents` integer NOT NULL,
	`currency` text DEFAULT 'USD' NOT NULL,
	`price_unit` text NOT NULL,
	`service_level` text NOT NULL,
	`duration` text,
	`service_model` text,
	`deleted_at` text,
	FOREIGN KEY (`offer_id`) REFERENCES `offers`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "tiers_position" CHECK("tiers"."position" >= 0),
	CONSTRAINT "tiers_min_households" CHECK("tiers"."min_households" >= 0),
	CONSTRAINT "tiers_max_households" CHECK("tiers"."max_households" is null or "tiers"."max_households" >= "tiers"."min_households"),
	CONSTRAINT "tiers_price_cents" CHECK("tiers"."price_cents" >= 0),
	CONSTRAINT "tiers_currency" CHECK(length("tiers"."currency") = 3)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `tiers_offer_position_unique` ON `tiers` (`offer_id`,`position`);--> statement-breakpoint
CREATE INDEX `tiers_offer_id_idx` ON `tiers` (`offer_id`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`email` text NOT NULL,
	`name` text NOT NULL,
	`phone` text,
	`platform_role` text DEFAULT 'none' NOT NULL,
	`created_at` text NOT NULL,
	`disabled_at` text,
	`deleted_at` text,
	CONSTRAINT "users_email_lowercase" CHECK("users"."email" = lower("users"."email")),
	CONSTRAINT "users_platform_role" CHECK("users"."platform_role" in ('none', 'platform_team'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);--> statement-breakpoint
CREATE TABLE `vendor_applications` (
	`id` text PRIMARY KEY NOT NULL,
	`vendor_id` text,
	`source` text NOT NULL,
	`invite_token_hash` text,
	`services` text NOT NULL,
	`service_area` text NOT NULL,
	`contact_email` text NOT NULL,
	`status` text DEFAULT 'submitted' NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "vendor_applications_source" CHECK("vendor_applications"."source" in ('preapproved_invite', 'request')),
	CONSTRAINT "vendor_applications_status" CHECK("vendor_applications"."status" in ('submitted', 'in_review', 'approved', 'rejected')),
	CONSTRAINT "vendor_applications_contact_email_lowercase" CHECK("vendor_applications"."contact_email" = lower("vendor_applications"."contact_email"))
);
--> statement-breakpoint
CREATE INDEX `vendor_applications_vendor_id_idx` ON `vendor_applications` (`vendor_id`);--> statement-breakpoint
CREATE TABLE `vendor_community_approvals` (
	`id` text PRIMARY KEY NOT NULL,
	`community_id` text NOT NULL,
	`vendor_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`decided_by` text,
	`decided_at` text,
	`deleted_at` text,
	FOREIGN KEY (`community_id`) REFERENCES `communities`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`decided_by`) REFERENCES `memberships`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "vendor_community_approvals_status" CHECK("vendor_community_approvals"."status" in ('pending', 'approved', 'rejected', 'revoked'))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vendor_community_approvals_community_vendor_unique` ON `vendor_community_approvals` (`community_id`,`vendor_id`);--> statement-breakpoint
CREATE INDEX `vendor_community_approvals_vendor_id_idx` ON `vendor_community_approvals` (`vendor_id`);--> statement-breakpoint
CREATE TABLE `vendor_users` (
	`id` text PRIMARY KEY NOT NULL,
	`vendor_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`vendor_id`) REFERENCES `vendors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `vendor_users_vendor_user_unique` ON `vendor_users` (`vendor_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `vendor_users_user_id_idx` ON `vendor_users` (`user_id`);--> statement-breakpoint
CREATE TABLE `vendors` (
	`id` text PRIMARY KEY NOT NULL,
	`business_name` text NOT NULL,
	`service_area` text NOT NULL,
	`platform_review_status` text DEFAULT 'pending' NOT NULL,
	`reviewed_by` text,
	`reviewed_at` text,
	`stripe_account_id` text,
	`created_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`reviewed_by`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "vendors_platform_review_status" CHECK("vendors"."platform_review_status" in ('pending', 'approved', 'rejected'))
);
