CREATE UNIQUE INDEX `signature_records_contract_role_unique` ON `signature_records` (`contract_id`,`signer_role`);
--> statement-breakpoint
-- Signed or ended contracts keep their rendered content. Status may still change.
CREATE TRIGGER contracts_signed_content_immutable
BEFORE UPDATE ON contracts
WHEN OLD.status IN ('signed', 'ended')
 AND (
   NEW.rendered_body IS NOT OLD.rendered_body
   OR NEW.sha256 IS NOT OLD.sha256
   OR NEW.community_id IS NOT OLD.community_id
   OR NEW.commitment_id IS NOT OLD.commitment_id
   OR NEW.homeowner_membership_id IS NOT OLD.homeowner_membership_id
   OR NEW.vendor_id IS NOT OLD.vendor_id
   OR NEW.offer_id IS NOT OLD.offer_id
   OR NEW.tier_schedule_offer_id IS NOT OLD.tier_schedule_offer_id
   OR NEW.template_id IS NOT OLD.template_id
   OR NEW.template_version IS NOT OLD.template_version
   OR NEW.pdf_r2_key IS NOT OLD.pdf_r2_key
   OR NEW.created_at IS NOT OLD.created_at
 )
BEGIN
  SELECT RAISE(ABORT, 'signed contract content is immutable');
END;
--> statement-breakpoint
-- Existing sessions stored recoverable tokens. Hashing starts after this migration.
DELETE FROM sessions;
