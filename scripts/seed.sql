-- SYNTHETIC seed data only. Fake names, example.com / example.test emails,
-- and obviously fake street addresses. Safe to re-run: inserts use OR IGNORE.

INSERT OR IGNORE INTO users (id, email, name, phone, platform_role, created_at, email_verified, updated_at) VALUES
  ('01SYNP1ATF0RM0000000000001', 'pat.platform@example.test', 'Pat Platform', NULL, 'platform_team', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYNADM1N0000000000000001', 'alex.admin@example.com', 'Alex Admin', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYN0WNERAAAA000000000001', 'avery.homeowner@example.com', 'Avery Homeowner', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYN0WNERBBBB000000000002', 'blake.homeowner@example.com', 'Blake Homeowner', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYNVEND0R000000000000001', 'casey.vendor@example.com', 'Casey Vendor', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO communities (id, name, slug, status, invite_token_hash, current_admin_membership_id, created_by, created_at) VALUES
  ('01SYNC0MMVNTY0000000000001', 'Example Oaks', 'example-oaks', 'active', 'eb8a9f854c6fcc428fe18630227c5f650aff39f1090f3f2bfe326527637bb727', NULL, '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO households (id, community_id, normalized_address, created_at) VALUES
  ('01SYNH0VSEH01D000000000001', '01SYNC0MMVNTY0000000000001', '100 example street', '2027-01-01T00:00:00.000Z'),
  ('01SYNH0VSEH01D000000000002', '01SYNC0MMVNTY0000000000001', '102 example street', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO resident_imports (id, community_id, r2_key, row_count, source_note, consent_status, imported_by, imported_at) VALUES
  ('01SYN1MP0RT000000000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0MMVNTY0000000000001/imports/synthetic-residents.csv', 2, 'Synthetic demo roster, not a real HOA list', 'not_verified', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO resident_records (id, community_id, import_id, normalized_name, normalized_address, normalized_email, raw_r2_key, created_at) VALUES
  ('01SYNRES1DENT0000000000001', '01SYNC0MMVNTY0000000000001', '01SYN1MP0RT000000000000001', 'avery homeowner', '100 example street', 'avery.homeowner@example.com', '01SYNC0MMVNTY0000000000001/imports/synthetic-residents.csv', '2027-01-01T00:00:00.000Z'),
  ('01SYNRES1DENT0000000000002', '01SYNC0MMVNTY0000000000001', '01SYN1MP0RT000000000000001', 'blake homeowner', '102 example street', 'blake.homeowner@example.com', '01SYNC0MMVNTY0000000000001/imports/synthetic-residents.csv', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO memberships (id, community_id, user_id, household_id, role, status, approval_source, matched_resident_record_id, financial_implications_agreed_at, financial_implications_version, decided_by, decided_at, created_at) VALUES
  ('01SYNMEMBADM1N000000000001', '01SYNC0MMVNTY0000000000001', '01SYNADM1N0000000000000001', NULL, 'admin', 'approved', 'admin', NULL, '2027-01-01T00:00:00.000Z', 'v1', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNMEMB0WNERA00000000001', '01SYNC0MMVNTY0000000000001', '01SYN0WNERAAAA000000000001', '01SYNH0VSEH01D000000000001', 'homeowner', 'approved', 'auto_match', '01SYNRES1DENT0000000000001', '2027-01-01T00:00:00.000Z', 'v1', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNMEMB0WNERB00000000002', '01SYNC0MMVNTY0000000000001', '01SYN0WNERBBBB000000000002', '01SYNH0VSEH01D000000000002', 'homeowner', 'approved', 'auto_match', '01SYNRES1DENT0000000000002', '2027-01-01T00:00:00.000Z', 'v1', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');

UPDATE communities
SET current_admin_membership_id = '01SYNMEMBADM1N000000000001'
WHERE id = '01SYNC0MMVNTY0000000000001';

INSERT OR IGNORE INTO admin_change_events (id, community_id, previous_admin_membership_id, new_admin_membership_id, changed_by, reason, created_at) VALUES
  ('01SYNADMCHNG00000000000001', '01SYNC0MMVNTY0000000000001', NULL, '01SYNMEMBADM1N000000000001', '01SYNP1ATF0RM0000000000001', 'Initial synthetic admin assignment', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO admin_concerns (id, community_id, raised_by_membership_id, body, status, created_at) VALUES
  ('01SYNCNCERN000000000000001', '01SYNC0MMVNTY0000000000001', '01SYNMEMB0WNERA00000000001', 'Synthetic concern for demo review flow.', 'open', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO vendors (id, business_name, service_area, platform_review_status, reviewed_by, reviewed_at, created_at) VALUES
  ('01SYNVEND0RBIZ000000000001', 'Fakes Lawn Co', 'Example County', 'approved', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO vendor_users (id, vendor_id, user_id, created_at) VALUES
  ('01SYNVENDVSER0000000000001', '01SYNVEND0RBIZ000000000001', '01SYNVEND0R000000000000001', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO vendor_applications (id, vendor_id, source, invite_token_hash, services, service_area, contact_email, status, created_at) VALUES
  ('01SYNVENDAPP0000000000001', '01SYNVEND0RBIZ000000000001', 'preapproved_invite', 'synthetic-vendor-invite-hash', '["lawn"]', 'Example County', 'casey.vendor@example.com', 'approved', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO vendor_community_approvals (id, community_id, vendor_id, status, decided_by, decided_at) VALUES
  ('01SYNVENDAPPR0000000000001', '01SYNC0MMVNTY0000000000001', '01SYNVEND0RBIZ000000000001', 'approved', '01SYNMEMBADM1N000000000001', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO categories (id, name, kind, model, config, review_status, created_by) VALUES
  ('01SYNCATEG0RY0000000000001', 'Lawn care', 'recurring', 'service', '{"unit":"visit"}', 'approved', '01SYNP1ATF0RM0000000000001'),
  ('01SYNCATEG0RY0000000000002', 'Sample streaming club', 'subscription', 'service', '{"unit":"month"}', 'approved', '01SYNP1ATF0RM0000000000001');

INSERT OR IGNORE INTO contract_templates (id, category_id, vendor_id, version, body_r2_key, sha256, legal_review_status) VALUES
  ('01SYNTEMP1ATE0000000000001', '01SYNCATEG0RY0000000000001', '01SYNVEND0RBIZ000000000001', 1, 'templates/synthetic-lawn-v1.txt', 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa', 'not_reviewed');

INSERT OR IGNORE INTO offers (id, community_id, category_id, vendor_id, title, description, commitment_modes, status, fee_config, contract_template_id, posted_by_membership_id, opens_at, closes_at, created_at) VALUES
  ('01SYN0FFERLAWN000000000001', '01SYNC0MMVNTY0000000000001', '01SYNCATEG0RY0000000000001', '01SYNVEND0RBIZ000000000001', 'Example Oaks lawn visits', 'Synthetic recurring lawn offer for local and demo environments.', 'both', 'open', '{"scenarios":[{"scenario":"pilot_offplatform","payer":"homeowner","type":"flat","amount":0}]}', '01SYNTEMP1ATE0000000000001', '01SYNMEMBADM1N000000000001', '2027-01-01T00:00:00.000Z', '2027-03-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO tiers (id, offer_id, position, min_households, max_households, price_cents, currency, price_unit, service_level, duration, service_model) VALUES
  ('01SYNT1ERBASE0000000000001', '01SYN0FFERLAWN000000000001', 0, 0, 1, 4500, 'USD', 'per_visit', 'Standard mow', 'season', 'crew'),
  ('01SYNT1ERNEXT0000000000002', '01SYN0FFERLAWN000000000001', 1, 2, NULL, 3500, 'USD', 'per_visit', 'Standard mow plus edge', 'season', 'crew');

INSERT OR IGNORE INTO existing_contract_checks (id, community_id, offer_id, household_id, method, answers, has_existing_contract, created_at) VALUES
  ('01SYNCHECKAAAA000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000001', 'questionnaire', '{"has_existing_contract":false}', 0, '2027-01-01T00:00:00.000Z'),
  ('01SYNCHECKBBBB000000000002', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000002', 'questionnaire', '{"has_existing_contract":false}', 0, '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, target_tier_id, status, start_date, existing_contract_check_id, locked_at, created_at, updated_at) VALUES
  ('01SYNC0MM1THARD00000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000001', '01SYNMEMB0WNERA00000000001', 'hard', NULL, 'locked', NULL, '01SYNCHECKAAAA000000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNC0MM1TS0FT00000000002', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000002', '01SYNMEMB0WNERB00000000002', 'soft', '01SYNT1ERNEXT0000000000002', 'open', NULL, '01SYNCHECKBBBB000000000002', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO tier_snapshots (id, community_id, offer_id, tier_id, locked_household_count, reason, caused_by_commitment_id, effective_from, created_at) VALUES
  ('01SYNSNAPSH0T0000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNT1ERBASE0000000000001', 1, 'commitment_locked', '01SYNC0MM1THARD00000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO contracts (id, community_id, commitment_id, homeowner_membership_id, vendor_id, offer_id, tier_schedule_offer_id, template_id, template_version, pdf_r2_key, sha256, status, created_at) VALUES
  ('01SYNC0NTRACT0000000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0MM1THARD00000000001', '01SYNMEMB0WNERA00000000001', '01SYNVEND0RBIZ000000000001', '01SYN0FFERLAWN000000000001', '01SYN0FFERLAWN000000000001', '01SYNTEMP1ATE0000000000001', 1, '01SYNC0MMVNTY0000000000001/contracts/synthetic-sample.pdf', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', 'signed', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO signature_records (id, contract_id, signer_role, signer_user_id, signer_email, consent_text_version, consent_checked_at, contract_sha256, signed_at, ip, user_agent, provider) VALUES
  ('01SYNS1GNATVRE000000000001', '01SYNC0NTRACT0000000000001', 'homeowner', '01SYN0WNERAAAA000000000001', 'avery.homeowner@example.com', 'v1', '2027-01-01T00:00:00.000Z', 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb', '2027-01-01T00:00:00.000Z', '203.0.113.10', 'SyntheticSeed/1.0', 'in_house');

INSERT OR IGNORE INTO payment_records (id, community_id, contract_id, period_start, period_end, amount_cents, currency, tier_snapshot_id, method_note, recorded_by_user_id, recorded_at, source) VALUES
  ('01SYNPAYMENT0000000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0NTRACT0000000000001', '2027-01-01', '2027-01-31', 4500, 'USD', '01SYNSNAPSH0T0000000000001', 'Synthetic off-platform check, no card data', '01SYNVEND0R000000000000001', '2027-01-15T00:00:00.000Z', 'manual_offplatform');

INSERT OR IGNORE INTO cancellations (id, community_id, commitment_id, requested_by_membership_id, effective_date, impact_summary, acknowledgement_required, status) VALUES
  ('01SYNCANCE1AT10N0000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0MM1THARD00000000001', '01SYNMEMB0WNERA00000000001', '2027-02-01', '{"homeowner_effect":"Synthetic preview only","group_count_before":1,"group_count_after":0,"tier_before_id":"01SYNT1ERBASE0000000000001","tier_after_id":"01SYNT1ERBASE0000000000001","price_before_cents":4500,"price_after_cents":4500,"price_changes_from":"2027-02-01"}', 0, 'previewed');

INSERT OR IGNORE INTO announcements (id, community_id, author_membership_id, title, body, published_at) VALUES
  ('01SYNN0T1CE000000000000001', '01SYNC0MMVNTY0000000000001', '01SYNMEMBADM1N000000000001', 'Welcome to Example Oaks', 'Synthetic announcement for local and demo environments.', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO offer_discussion_posts (id, community_id, offer_id, author_membership_id, body, status, created_at) VALUES
  ('01SYND1SCVSS0000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNMEMB0WNERA00000000001', 'Synthetic praise post for the lawn offer.', 'visible', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO notifications (id, community_id, recipient_user_id, event, payload, channel, created_at) VALUES
  ('01SYNNOTICE000000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0WNERAAAA000000000001', 'offer.posted', '{"offer_id":"01SYN0FFERLAWN000000000001"}', 'in_app', '2027-01-01T00:00:00.000Z');

INSERT OR IGNORE INTO audit_logs (id, actor_user_id, community_id, action, resource_type, resource_id, metadata, created_at) VALUES
  ('01SYNAVD1TLOG0000000000001', '01SYNP1ATF0RM0000000000001', '01SYNC0MMVNTY0000000000001', 'community.seed', 'community', '01SYNC0MMVNTY0000000000001', '{"synthetic":true}', '2027-01-01T00:00:00.000Z');
