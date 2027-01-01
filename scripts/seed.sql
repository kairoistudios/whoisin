-- SYNTHETIC seed data only. Fake names, example.com / example.test emails,
-- and obviously fake street addresses. Safe to re-run: inserts upsert on id
-- so seeded rows converge to these values.

INSERT INTO users (id, email, name, phone, platform_role, created_at, email_verified, updated_at) VALUES
  ('01SYNP1ATF0RM0000000000001', 'pat.platform@example.test', 'Pat Platform', NULL, 'platform_team', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYNADM1N0000000000000001', 'alex.admin@example.com', 'Alex Admin', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYN0WNERAAAA000000000001', 'avery.homeowner@example.com', 'Avery Homeowner', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYN0WNERBBBB000000000002', 'blake.homeowner@example.com', 'Blake Homeowner', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYNVEND0R000000000000001', 'casey.vendor@example.com', 'Casey Vendor', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYNVEND0R000000000000002', 'riley.vendor@example.com', 'Riley Vendor', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z'),
  ('01SYNVEND0R000000000000003', 'dana.vendor@example.com', 'Dana Vendor', NULL, 'none', '2027-01-01T00:00:00.000Z', 1, '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  email = excluded.email,
  name = excluded.name,
  phone = excluded.phone,
  platform_role = excluded.platform_role,
  created_at = excluded.created_at,
  email_verified = excluded.email_verified,
  updated_at = excluded.updated_at;

INSERT INTO communities (id, name, slug, status, invite_token_hash, current_admin_membership_id, created_by, created_at) VALUES
  ('01SYNC0MMVNTY0000000000001', 'Example Oaks', 'example-oaks', 'active', 'eb8a9f854c6fcc428fe18630227c5f650aff39f1090f3f2bfe326527637bb727', NULL, '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  slug = excluded.slug,
  status = excluded.status,
  invite_token_hash = excluded.invite_token_hash,
  current_admin_membership_id = excluded.current_admin_membership_id,
  created_by = excluded.created_by,
  created_at = excluded.created_at;

INSERT INTO households (id, community_id, normalized_address, created_at) VALUES
  ('01SYNH0VSEH01D000000000001', '01SYNC0MMVNTY0000000000001', '100 example street', '2027-01-01T00:00:00.000Z'),
  ('01SYNH0VSEH01D000000000002', '01SYNC0MMVNTY0000000000001', '102 example street', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  normalized_address = excluded.normalized_address,
  created_at = excluded.created_at;

INSERT INTO resident_imports (id, community_id, r2_key, row_count, source_note, consent_status, imported_by, imported_at) VALUES
  ('01SYN1MP0RT000000000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0MMVNTY0000000000001/imports/synthetic-residents.csv', 2, 'Synthetic demo roster, not a real HOA list', 'not_verified', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  r2_key = excluded.r2_key,
  row_count = excluded.row_count,
  source_note = excluded.source_note,
  consent_status = excluded.consent_status,
  imported_by = excluded.imported_by,
  imported_at = excluded.imported_at;

INSERT INTO resident_records (id, community_id, import_id, normalized_name, normalized_address, normalized_email, raw_r2_key, created_at) VALUES
  ('01SYNRES1DENT0000000000001', '01SYNC0MMVNTY0000000000001', '01SYN1MP0RT000000000000001', 'avery homeowner', '100 example street', 'avery.homeowner@example.com', '01SYNC0MMVNTY0000000000001/imports/synthetic-residents.csv', '2027-01-01T00:00:00.000Z'),
  ('01SYNRES1DENT0000000000002', '01SYNC0MMVNTY0000000000001', '01SYN1MP0RT000000000000001', 'blake homeowner', '102 example street', 'blake.homeowner@example.com', '01SYNC0MMVNTY0000000000001/imports/synthetic-residents.csv', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  import_id = excluded.import_id,
  normalized_name = excluded.normalized_name,
  normalized_address = excluded.normalized_address,
  normalized_email = excluded.normalized_email,
  raw_r2_key = excluded.raw_r2_key,
  created_at = excluded.created_at;

INSERT INTO memberships (id, community_id, user_id, household_id, role, status, approval_source, matched_resident_record_id, financial_implications_agreed_at, financial_implications_version, decided_by, decided_at, created_at) VALUES
  ('01SYNMEMBADM1N000000000001', '01SYNC0MMVNTY0000000000001', '01SYNADM1N0000000000000001', NULL, 'admin', 'approved', 'admin', NULL, '2027-01-01T00:00:00.000Z', 'v1', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNMEMB0WNERA00000000001', '01SYNC0MMVNTY0000000000001', '01SYN0WNERAAAA000000000001', '01SYNH0VSEH01D000000000001', 'homeowner', 'approved', 'auto_match', '01SYNRES1DENT0000000000001', '2027-01-01T00:00:00.000Z', 'v1', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNMEMB0WNERB00000000002', '01SYNC0MMVNTY0000000000001', '01SYN0WNERBBBB000000000002', '01SYNH0VSEH01D000000000002', 'homeowner', 'approved', 'auto_match', '01SYNRES1DENT0000000000002', '2027-01-01T00:00:00.000Z', 'v1', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  user_id = excluded.user_id,
  household_id = excluded.household_id,
  role = excluded.role,
  status = excluded.status,
  approval_source = excluded.approval_source,
  matched_resident_record_id = excluded.matched_resident_record_id,
  financial_implications_agreed_at = excluded.financial_implications_agreed_at,
  financial_implications_version = excluded.financial_implications_version,
  decided_by = excluded.decided_by,
  decided_at = excluded.decided_at,
  created_at = excluded.created_at;

UPDATE communities
SET current_admin_membership_id = '01SYNMEMBADM1N000000000001'
WHERE id = '01SYNC0MMVNTY0000000000001';

INSERT INTO admin_change_events (id, community_id, previous_admin_membership_id, new_admin_membership_id, changed_by, reason, created_at) VALUES
  ('01SYNADMCHNG00000000000001', '01SYNC0MMVNTY0000000000001', NULL, '01SYNMEMBADM1N000000000001', '01SYNP1ATF0RM0000000000001', 'Initial synthetic admin assignment', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  previous_admin_membership_id = excluded.previous_admin_membership_id,
  new_admin_membership_id = excluded.new_admin_membership_id,
  changed_by = excluded.changed_by,
  reason = excluded.reason,
  created_at = excluded.created_at;

INSERT INTO admin_concerns (id, community_id, raised_by_membership_id, body, status, created_at) VALUES
  ('01SYNCNCERN000000000000001', '01SYNC0MMVNTY0000000000001', '01SYNMEMB0WNERA00000000001', 'Synthetic concern for demo review flow.', 'open', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  raised_by_membership_id = excluded.raised_by_membership_id,
  body = excluded.body,
  status = excluded.status,
  created_at = excluded.created_at;

INSERT INTO vendors (id, business_name, service_area, platform_review_status, reviewed_by, reviewed_at, created_at) VALUES
  ('01SYNVEND0RBIZ000000000001', 'Fakes Lawn Co', 'Example County', 'approved', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNVEND0RBIZ000000000002', 'Other Hedge Co', 'Example County', 'approved', '01SYNP1ATF0RM0000000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNVEND0RBIZ000000000003', 'Pending Mulch Co', 'Example County', 'pending', NULL, NULL, '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  business_name = excluded.business_name,
  service_area = excluded.service_area,
  platform_review_status = excluded.platform_review_status,
  reviewed_by = excluded.reviewed_by,
  reviewed_at = excluded.reviewed_at,
  created_at = excluded.created_at;

INSERT INTO vendor_users (id, vendor_id, user_id, created_at) VALUES
  ('01SYNVENDVSER0000000000001', '01SYNVEND0RBIZ000000000001', '01SYNVEND0R000000000000001', '2027-01-01T00:00:00.000Z'),
  ('01SYNVENDVSER0000000000002', '01SYNVEND0RBIZ000000000002', '01SYNVEND0R000000000000002', '2027-01-01T00:00:00.000Z'),
  ('01SYNVENDVSER0000000000003', '01SYNVEND0RBIZ000000000003', '01SYNVEND0R000000000000003', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  vendor_id = excluded.vendor_id,
  user_id = excluded.user_id,
  created_at = excluded.created_at;

INSERT INTO vendor_applications (id, vendor_id, source, invite_token_hash, services, service_area, contact_email, status, created_at) VALUES
  ('01SYNVENDAPP0000000000001', '01SYNVEND0RBIZ000000000001', 'preapproved_invite', 'synthetic-vendor-invite-hash', '["lawn"]', 'Example County', 'casey.vendor@example.com', 'approved', '2027-01-01T00:00:00.000Z'),
  ('01SYNVENDAPP0000000000002', '01SYNVEND0RBIZ000000000002', 'request', NULL, '["hedge"]', 'Example County', 'riley.vendor@example.com', 'approved', '2027-01-01T00:00:00.000Z'),
  ('01SYNVENDAPP0000000000003', '01SYNVEND0RBIZ000000000003', 'request', NULL, '["mulch"]', 'Example County', 'dana.vendor@example.com', 'submitted', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  vendor_id = excluded.vendor_id,
  source = excluded.source,
  invite_token_hash = excluded.invite_token_hash,
  services = excluded.services,
  service_area = excluded.service_area,
  contact_email = excluded.contact_email,
  status = excluded.status,
  created_at = excluded.created_at;

INSERT INTO vendor_community_approvals (id, community_id, vendor_id, status, decided_by, decided_at) VALUES
  ('01SYNVENDAPPR0000000000001', '01SYNC0MMVNTY0000000000001', '01SYNVEND0RBIZ000000000001', 'approved', '01SYNMEMBADM1N000000000001', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  vendor_id = excluded.vendor_id,
  status = excluded.status,
  decided_by = excluded.decided_by,
  decided_at = excluded.decided_at;

INSERT INTO categories (id, name, kind, model, config, review_status, created_by) VALUES
  ('01SYNCATEG0RY0000000000001', 'Lawn care', 'recurring', 'service', '{"unit":"visit"}', 'approved', '01SYNP1ATF0RM0000000000001'),
  ('01SYNCATEG0RY0000000000002', 'Sample streaming club', 'subscription', 'service', '{"unit":"month"}', 'approved', '01SYNP1ATF0RM0000000000001')
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  kind = excluded.kind,
  model = excluded.model,
  config = excluded.config,
  review_status = excluded.review_status,
  created_by = excluded.created_by;

INSERT INTO contract_templates (id, category_id, vendor_id, version, body_r2_key, body, sha256, legal_review_status) VALUES
  ('01SYNTEMP1ATE0000000000001', '01SYNCATEG0RY0000000000001', '01SYNVEND0RBIZ000000000001', 1, 'templates/synthetic-lawn-v1.txt', 'PLACEHOLDER TEMPLATE TEXT. Pending legal review.
This is not a real contract and must not be used with real homeowners.', '763758110128d9c1d923d68405ca08f35c57388f71ebf9aac6708376135dad82', 'not_reviewed')
ON CONFLICT(id) DO UPDATE SET
  category_id = excluded.category_id,
  vendor_id = excluded.vendor_id,
  version = excluded.version,
  body_r2_key = excluded.body_r2_key,
  body = excluded.body,
  sha256 = excluded.sha256,
  legal_review_status = excluded.legal_review_status;

INSERT INTO offers (id, community_id, category_id, vendor_id, title, description, commitment_modes, status, fee_config, contract_template_id, posted_by_membership_id, opens_at, closes_at, created_at) VALUES
  ('01SYN0FFERLAWN000000000001', '01SYNC0MMVNTY0000000000001', '01SYNCATEG0RY0000000000001', '01SYNVEND0RBIZ000000000001', 'Example Oaks lawn visits', 'Synthetic recurring lawn offer for local and demo environments.', 'both', 'open', '{"scenarios":[{"scenario":"pilot_offplatform","payer":"homeowner","type":"flat","amount":0}]}', '01SYNTEMP1ATE0000000000001', '01SYNMEMBADM1N000000000001', '2027-01-01T00:00:00.000Z', '2027-03-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  category_id = excluded.category_id,
  vendor_id = excluded.vendor_id,
  title = excluded.title,
  description = excluded.description,
  commitment_modes = excluded.commitment_modes,
  status = excluded.status,
  fee_config = excluded.fee_config,
  contract_template_id = excluded.contract_template_id,
  posted_by_membership_id = excluded.posted_by_membership_id,
  opens_at = excluded.opens_at,
  closes_at = excluded.closes_at,
  created_at = excluded.created_at;

INSERT INTO tiers (id, offer_id, position, min_households, max_households, price_cents, currency, price_unit, service_level, duration, service_model) VALUES
  ('01SYNT1ERBASE0000000000001', '01SYN0FFERLAWN000000000001', 0, 0, 1, 4500, 'USD', 'per_visit', 'Standard mow', 'season', 'crew'),
  ('01SYNT1ERNEXT0000000000002', '01SYN0FFERLAWN000000000001', 1, 2, NULL, 3500, 'USD', 'per_visit', 'Standard mow plus edge', 'season', 'crew')
ON CONFLICT(id) DO UPDATE SET
  offer_id = excluded.offer_id,
  position = excluded.position,
  min_households = excluded.min_households,
  max_households = excluded.max_households,
  price_cents = excluded.price_cents,
  currency = excluded.currency,
  price_unit = excluded.price_unit,
  service_level = excluded.service_level,
  duration = excluded.duration,
  service_model = excluded.service_model;

INSERT INTO existing_contract_checks (id, community_id, offer_id, household_id, method, answers, has_existing_contract, created_at) VALUES
  ('01SYNCHECKAAAA000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000001', 'questionnaire', '{"has_existing_contract":false}', 0, '2027-01-01T00:00:00.000Z'),
  ('01SYNCHECKBBBB000000000002', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000002', 'questionnaire', '{"has_existing_contract":false}', 0, '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  offer_id = excluded.offer_id,
  household_id = excluded.household_id,
  method = excluded.method,
  answers = excluded.answers,
  has_existing_contract = excluded.has_existing_contract,
  created_at = excluded.created_at;

-- Extra active rows from local walkthroughs would collide with the partial
-- unique index when seeded commitments are restored to open/locked.
UPDATE commitments
SET status = 'canceled', updated_at = '2027-01-01T00:00:00.000Z'
WHERE offer_id = '01SYN0FFERLAWN000000000001'
  AND household_id IN ('01SYNH0VSEH01D000000000001', '01SYNH0VSEH01D000000000002')
  AND status IN ('open', 'locked')
  AND id NOT IN ('01SYNC0MM1THARD00000000001', '01SYNC0MM1TS0FT00000000002');

INSERT INTO commitments (id, community_id, offer_id, household_id, created_by_membership_id, kind, target_tier_id, status, start_date, existing_contract_check_id, locked_at, created_at, updated_at) VALUES
  ('01SYNC0MM1THARD00000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000001', '01SYNMEMB0WNERA00000000001', 'hard', NULL, 'locked', NULL, '01SYNCHECKAAAA000000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z'),
  ('01SYNC0MM1TS0FT00000000002', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNH0VSEH01D000000000002', '01SYNMEMB0WNERB00000000002', 'soft', '01SYNT1ERNEXT0000000000002', 'open', NULL, '01SYNCHECKBBBB000000000002', NULL, '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  offer_id = excluded.offer_id,
  household_id = excluded.household_id,
  created_by_membership_id = excluded.created_by_membership_id,
  kind = excluded.kind,
  target_tier_id = excluded.target_tier_id,
  status = excluded.status,
  start_date = excluded.start_date,
  existing_contract_check_id = excluded.existing_contract_check_id,
  locked_at = excluded.locked_at,
  created_at = excluded.created_at,
  updated_at = excluded.updated_at;

INSERT INTO tier_snapshots (id, community_id, offer_id, tier_id, locked_household_count, reason, caused_by_commitment_id, effective_from, created_at) VALUES
  ('01SYNSNAPSH0T0000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNT1ERBASE0000000000001', 1, 'commitment_locked', '01SYNC0MM1THARD00000000001', '2027-01-01T00:00:00.000Z', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  offer_id = excluded.offer_id,
  tier_id = excluded.tier_id,
  locked_household_count = excluded.locked_household_count,
  reason = excluded.reason,
  caused_by_commitment_id = excluded.caused_by_commitment_id,
  effective_from = excluded.effective_from,
  created_at = excluded.created_at;

INSERT INTO contracts (id, community_id, commitment_id, homeowner_membership_id, vendor_id, offer_id, tier_schedule_offer_id, template_id, template_version, pdf_r2_key, rendered_body, sha256, status, created_at) VALUES
  ('01SYNC0NTRACT0000000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0MM1THARD00000000001', '01SYNMEMB0WNERA00000000001', '01SYNVEND0RBIZ000000000001', '01SYN0FFERLAWN000000000001', '01SYN0FFERLAWN000000000001', '01SYNTEMP1ATE0000000000001', 1, '01SYNC0MMVNTY0000000000001/contracts/01SYNC0NTRACT0000000000001.txt', 'WHO IS IN CONTRACT
PENDING LEGAL REVIEW. Placeholder financial and legal copy. Not for real homeowners.

Template: 01SYNTEMP1ATE0000000000001 version 1
Template legal review: not_reviewed
Community: Example Oaks (01SYNC0MMVNTY0000000000001)
Offer: Example Oaks lawn visits (01SYN0FFERLAWN000000000001)
Vendor: Fakes Lawn Co (01SYNVEND0RBIZ000000000001)
Household: 100 example street (01SYNH0VSEH01D000000000001)
Homeowner: Avery Homeowner <avery.homeowner@example.com> (01SYNMEMB0WNERA00000000001)
Commitment: 01SYNC0MM1THARD00000000001 (hard)
Start date: on lock

This contract binds the homeowner to the offer''s tier schedule, not to a fixed price.
Each service period is priced at the tier in effect when the period starts.
If the locked household count changes, the new price applies from the next service.

Tier schedule:
- position 0: 0-1 households, 4500 USD per_visit, Standard mow · season · crew
- position 1: 2+ households, 3500 USD per_visit, Standard mow plus edge · season · crew

Template body:
PLACEHOLDER TEMPLATE TEXT. Pending legal review.
This is not a real contract and must not be used with real homeowners.
', '2418adfc41ad57ea8dfd27fc468e0f77458629f7866e88db47ee51ff1c0591f1', 'signed', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  commitment_id = excluded.commitment_id,
  homeowner_membership_id = excluded.homeowner_membership_id,
  vendor_id = excluded.vendor_id,
  offer_id = excluded.offer_id,
  tier_schedule_offer_id = excluded.tier_schedule_offer_id,
  template_id = excluded.template_id,
  template_version = excluded.template_version,
  pdf_r2_key = excluded.pdf_r2_key,
  rendered_body = excluded.rendered_body,
  sha256 = excluded.sha256,
  status = excluded.status,
  created_at = excluded.created_at
WHERE contracts.status NOT IN ('signed', 'ended');

-- signature_records is insert-only; UPDATE is blocked by trigger.
INSERT INTO signature_records (id, contract_id, signer_role, signer_user_id, signer_email, consent_text_version, consent_checked_at, contract_sha256, signed_at, ip, user_agent, provider) VALUES
  ('01SYNS1GNATVRE000000000001', '01SYNC0NTRACT0000000000001', 'homeowner', '01SYN0WNERAAAA000000000001', 'avery.homeowner@example.com', 'v1-pending-legal-review', '2027-01-01T00:00:00.000Z', '2418adfc41ad57ea8dfd27fc468e0f77458629f7866e88db47ee51ff1c0591f1', '2027-01-01T00:00:00.000Z', '203.0.113.10', 'SyntheticSeed/1.0', 'in_house')
ON CONFLICT(id) DO NOTHING;

INSERT INTO payment_records (id, community_id, contract_id, period_start, period_end, amount_cents, currency, tier_snapshot_id, method_note, recorded_by_user_id, recorded_at, source) VALUES
  ('01SYNPAYMENT0000000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0NTRACT0000000000001', '2027-01-01', '2027-01-31', 4500, 'USD', '01SYNSNAPSH0T0000000000001', 'Synthetic off-platform check, no card data', '01SYNVEND0R000000000000001', '2027-01-15T00:00:00.000Z', 'manual_offplatform')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  contract_id = excluded.contract_id,
  period_start = excluded.period_start,
  period_end = excluded.period_end,
  amount_cents = excluded.amount_cents,
  currency = excluded.currency,
  tier_snapshot_id = excluded.tier_snapshot_id,
  method_note = excluded.method_note,
  recorded_by_user_id = excluded.recorded_by_user_id,
  recorded_at = excluded.recorded_at,
  source = excluded.source;

INSERT INTO cancellations (id, community_id, commitment_id, requested_by_membership_id, effective_date, impact_summary, acknowledgement_required, status) VALUES
  ('01SYNCANCE1AT10N0000000001', '01SYNC0MMVNTY0000000000001', '01SYNC0MM1THARD00000000001', '01SYNMEMB0WNERA00000000001', '2027-02-01', '{"homeowner_effect":"Synthetic preview only","group_count_before":1,"group_count_after":0,"tier_before_id":"01SYNT1ERBASE0000000000001","tier_after_id":"01SYNT1ERBASE0000000000001","price_before_cents":4500,"price_after_cents":4500,"price_changes_from":"2027-02-01"}', 0, 'previewed')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  commitment_id = excluded.commitment_id,
  requested_by_membership_id = excluded.requested_by_membership_id,
  effective_date = excluded.effective_date,
  impact_summary = excluded.impact_summary,
  acknowledgement_required = excluded.acknowledgement_required,
  status = excluded.status;

INSERT INTO announcements (id, community_id, author_membership_id, title, body, published_at) VALUES
  ('01SYNN0T1CE000000000000001', '01SYNC0MMVNTY0000000000001', '01SYNMEMBADM1N000000000001', 'Welcome to Example Oaks', 'Synthetic announcement for local and demo environments.', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  author_membership_id = excluded.author_membership_id,
  title = excluded.title,
  body = excluded.body,
  published_at = excluded.published_at;

INSERT INTO offer_discussion_posts (id, community_id, offer_id, author_membership_id, body, status, created_at) VALUES
  ('01SYND1SCVSS0000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0FFERLAWN000000000001', '01SYNMEMB0WNERA00000000001', 'Synthetic praise post for the lawn offer.', 'visible', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  offer_id = excluded.offer_id,
  author_membership_id = excluded.author_membership_id,
  body = excluded.body,
  status = excluded.status,
  created_at = excluded.created_at;

INSERT INTO notifications (id, community_id, recipient_user_id, event, payload, channel, created_at) VALUES
  ('01SYNNOTICE000000000000001', '01SYNC0MMVNTY0000000000001', '01SYN0WNERAAAA000000000001', 'offer.posted', '{"offer_id":"01SYN0FFERLAWN000000000001"}', 'in_app', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO UPDATE SET
  community_id = excluded.community_id,
  recipient_user_id = excluded.recipient_user_id,
  event = excluded.event,
  payload = excluded.payload,
  channel = excluded.channel,
  created_at = excluded.created_at;

-- audit_logs is append-only; UPDATE is blocked by trigger.
INSERT INTO audit_logs (id, actor_user_id, community_id, action, resource_type, resource_id, metadata, created_at) VALUES
  ('01SYNAVD1TLOG0000000000001', '01SYNP1ATF0RM0000000000001', '01SYNC0MMVNTY0000000000001', 'community.seed', 'community', '01SYNC0MMVNTY0000000000001', '{"synthetic":true}', '2027-01-01T00:00:00.000Z')
ON CONFLICT(id) DO NOTHING;
