import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";

/**
 * Who Is In v1 schema — every entity in architecture §1.
 * IDs are text ULIDs. Timestamps are UTC ISO strings. Money is integer cents
 * plus a currency code. Tenant-owned rows carry community_id. Soft deletes use
 * deleted_at except SignatureRecord and AuditLog (insert/append only).
 */

const id = (name = "id") => text(name).primaryKey();
const ts = (name: string) => text(name).notNull();
const optionalTs = (name: string) => text(name);

export const users = sqliteTable(
  "users",
  {
    id: id(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    phone: text("phone"),
    platformRole: text("platform_role").notNull().default("none"),
    createdAt: ts("created_at"),
    disabledAt: optionalTs("disabled_at"),
    deletedAt: optionalTs("deleted_at"),
    // Better Auth user-model fields. The architecture User stays the identity
    // record; these columns exist so magic-link sessions can reuse `users`.
    emailVerified: integer("email_verified", { mode: "boolean" })
      .notNull()
      .default(false),
    image: text("image"),
    updatedAt: text("updated_at").notNull().default("1970-01-01T00:00:00.000Z"),
  },
  (table) => [
    uniqueIndex("users_email_unique").on(table.email),
    check("users_email_lowercase", sql`${table.email} = lower(${table.email})`),
    check(
      "users_platform_role",
      sql`${table.platformRole} in ('none', 'platform_team')`,
    ),
  ],
);

export const communities = sqliteTable(
  "communities",
  {
    id: id(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    status: text("status").notNull(),
    inviteTokenHash: text("invite_token_hash").notNull(),
    currentAdminMembershipId: text("current_admin_membership_id").references(
      (): AnySQLiteColumn => memberships.id,
    ),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("communities_slug_unique").on(table.slug),
    index("communities_created_by_idx").on(table.createdBy),
    check(
      "communities_status",
      sql`${table.status} in ('requested', 'active', 'archived')`,
    ),
  ],
);

export const households = sqliteTable(
  "households",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    normalizedAddress: text("normalized_address").notNull(),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("households_community_address_unique").on(
      table.communityId,
      table.normalizedAddress,
    ),
    index("households_community_id_idx").on(table.communityId),
  ],
);

export const memberships = sqliteTable(
  "memberships",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    householdId: text("household_id").references(() => households.id),
    role: text("role").notNull(),
    status: text("status").notNull(),
    approvalSource: text("approval_source"),
    matchedResidentRecordId: text("matched_resident_record_id").references(
      (): AnySQLiteColumn => residentRecords.id,
    ),
    financialImplicationsAgreedAt: optionalTs("financial_implications_agreed_at"),
    financialImplicationsVersion: text("financial_implications_version"),
    decidedBy: text("decided_by").references(() => users.id),
    decidedAt: optionalTs("decided_at"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("memberships_community_user_unique").on(
      table.communityId,
      table.userId,
    ),
    index("memberships_community_id_idx").on(table.communityId),
    index("memberships_household_id_idx").on(table.householdId),
    check("memberships_role", sql`${table.role} in ('homeowner', 'admin')`),
    check(
      "memberships_status",
      sql`${table.status} in ('pending', 'approved', 'rejected')`,
    ),
    check(
      "memberships_approval_source",
      sql`${table.approvalSource} is null or ${table.approvalSource} in ('auto_match', 'admin')`,
    ),
  ],
);

export const residentImports = sqliteTable(
  "resident_imports",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    r2Key: text("r2_key").notNull(),
    rowCount: integer("row_count").notNull(),
    sourceNote: text("source_note").notNull(),
    consentStatus: text("consent_status").notNull().default("not_verified"),
    importedBy: text("imported_by")
      .notNull()
      .references(() => users.id),
    importedAt: ts("imported_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("resident_imports_community_id_idx").on(table.communityId),
    check(
      "resident_imports_consent_status",
      sql`${table.consentStatus} in ('not_verified', 'board_consent_recorded')`,
    ),
    check("resident_imports_row_count", sql`${table.rowCount} >= 0`),
  ],
);

export const residentRecords = sqliteTable(
  "resident_records",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    importId: text("import_id")
      .notNull()
      .references(() => residentImports.id),
    normalizedName: text("normalized_name").notNull(),
    normalizedAddress: text("normalized_address").notNull(),
    normalizedEmail: text("normalized_email"),
    rawR2Key: text("raw_r2_key").notNull(),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("resident_records_community_id_idx").on(table.communityId),
    index("resident_records_import_id_idx").on(table.importId),
    index("resident_records_match_idx").on(
      table.communityId,
      table.normalizedName,
      table.normalizedAddress,
      table.normalizedEmail,
    ),
  ],
);

export const adminChangeEvents = sqliteTable(
  "admin_change_events",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    previousAdminMembershipId: text("previous_admin_membership_id").references(
      () => memberships.id,
    ),
    newAdminMembershipId: text("new_admin_membership_id")
      .notNull()
      .references(() => memberships.id),
    changedBy: text("changed_by")
      .notNull()
      .references(() => users.id),
    reason: text("reason"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [index("admin_change_events_community_id_idx").on(table.communityId)],
);

export const adminConcerns = sqliteTable(
  "admin_concerns",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    raisedByMembershipId: text("raised_by_membership_id")
      .notNull()
      .references(() => memberships.id),
    body: text("body").notNull(),
    status: text("status").notNull().default("open"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("admin_concerns_community_id_idx").on(table.communityId),
    check(
      "admin_concerns_status",
      sql`${table.status} in ('open', 'reviewed', 'closed')`,
    ),
  ],
);

export const vendors = sqliteTable(
  "vendors",
  {
    id: id(),
    businessName: text("business_name").notNull(),
    serviceArea: text("service_area").notNull(),
    platformReviewStatus: text("platform_review_status").notNull().default("pending"),
    reviewedBy: text("reviewed_by").references(() => users.id),
    reviewedAt: optionalTs("reviewed_at"),
    stripeAccountId: text("stripe_account_id"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    check(
      "vendors_platform_review_status",
      sql`${table.platformReviewStatus} in ('pending', 'approved', 'rejected')`,
    ),
  ],
);

/** Join table for Vendor.contact_user_ids. */
export const vendorUsers = sqliteTable(
  "vendor_users",
  {
    id: id(),
    vendorId: text("vendor_id")
      .notNull()
      .references(() => vendors.id),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("vendor_users_vendor_user_unique").on(table.vendorId, table.userId),
    index("vendor_users_user_id_idx").on(table.userId),
  ],
);

export const vendorApplications = sqliteTable(
  "vendor_applications",
  {
    id: id(),
    vendorId: text("vendor_id").references(() => vendors.id),
    source: text("source").notNull(),
    inviteTokenHash: text("invite_token_hash"),
    services: text("services", { mode: "json" }).$type<string[]>().notNull(),
    serviceArea: text("service_area").notNull(),
    contactEmail: text("contact_email").notNull(),
    status: text("status").notNull().default("submitted"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("vendor_applications_vendor_id_idx").on(table.vendorId),
    check(
      "vendor_applications_source",
      sql`${table.source} in ('preapproved_invite', 'request')`,
    ),
    check(
      "vendor_applications_status",
      sql`${table.status} in ('submitted', 'in_review', 'approved', 'rejected')`,
    ),
    check(
      "vendor_applications_contact_email_lowercase",
      sql`${table.contactEmail} = lower(${table.contactEmail})`,
    ),
  ],
);

export const vendorCommunityApprovals = sqliteTable(
  "vendor_community_approvals",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    vendorId: text("vendor_id")
      .notNull()
      .references(() => vendors.id),
    status: text("status").notNull().default("pending"),
    decidedBy: text("decided_by").references(() => memberships.id),
    decidedAt: optionalTs("decided_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("vendor_community_approvals_community_vendor_unique").on(
      table.communityId,
      table.vendorId,
    ),
    index("vendor_community_approvals_vendor_id_idx").on(table.vendorId),
    check(
      "vendor_community_approvals_status",
      sql`${table.status} in ('pending', 'approved', 'rejected', 'revoked')`,
    ),
  ],
);

export const categories = sqliteTable(
  "categories",
  {
    id: id(),
    name: text("name").notNull(),
    kind: text("kind").notNull(),
    model: text("model").notNull(),
    config: text("config", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull(),
    reviewStatus: text("review_status").notNull().default("pending"),
    createdBy: text("created_by")
      .notNull()
      .references(() => users.id),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    check(
      "categories_kind",
      sql`${table.kind} in ('recurring', 'one_time', 'subscription')`,
    ),
    check("categories_model", sql`${table.model} in ('service', 'project')`),
    check(
      "categories_review_status",
      sql`${table.reviewStatus} in ('pending', 'approved', 'rejected')`,
    ),
  ],
);

export const contractTemplates = sqliteTable(
  "contract_templates",
  {
    id: id(),
    categoryId: text("category_id").references(() => categories.id),
    vendorId: text("vendor_id").references(() => vendors.id),
    version: integer("version").notNull(),
    bodyR2Key: text("body_r2_key").notNull(),
    // Canonical template text lives in D1 while private R2 is deferred.
    body: text("body"),
    sha256: text("sha256").notNull(),
    legalReviewStatus: text("legal_review_status").notNull().default("not_reviewed"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("contract_templates_scope_version_unique").on(
      table.categoryId,
      table.vendorId,
      table.version,
    ),
    check("contract_templates_version", sql`${table.version} >= 1`),
    check(
      "contract_templates_legal_review_status",
      sql`${table.legalReviewStatus} in ('not_reviewed', 'reviewed')`,
    ),
  ],
);

export const offers = sqliteTable(
  "offers",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id),
    vendorId: text("vendor_id")
      .notNull()
      .references(() => vendors.id),
    title: text("title").notNull(),
    description: text("description").notNull(),
    commitmentModes: text("commitment_modes").notNull(),
    status: text("status").notNull().default("draft"),
    feeConfig: text("fee_config", { mode: "json" }).$type<FeeConfig>().notNull(),
    contractTemplateId: text("contract_template_id")
      .notNull()
      .references(() => contractTemplates.id),
    postedByMembershipId: text("posted_by_membership_id").references(
      () => memberships.id,
    ),
    opensAt: optionalTs("opens_at"),
    closesAt: optionalTs("closes_at"),
    withdrawnAt: optionalTs("withdrawn_at"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("offers_community_id_idx").on(table.communityId),
    index("offers_vendor_id_idx").on(table.vendorId),
    check(
      "offers_commitment_modes",
      sql`${table.commitmentModes} in ('soft', 'hard', 'both')`,
    ),
    check(
      "offers_status",
      sql`${table.status} in ('draft', 'open', 'withdrawn', 'closed')`,
    ),
  ],
);

export const tiers = sqliteTable(
  "tiers",
  {
    id: id(),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id),
    position: integer("position").notNull(),
    minHouseholds: integer("min_households").notNull(),
    maxHouseholds: integer("max_households"),
    priceCents: integer("price_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    priceUnit: text("price_unit").notNull(),
    serviceLevel: text("service_level").notNull(),
    duration: text("duration"),
    serviceModel: text("service_model"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("tiers_offer_position_unique")
      .on(table.offerId, table.position)
      .where(sql`${table.deletedAt} is null`),
    index("tiers_offer_id_idx").on(table.offerId),
    check("tiers_position", sql`${table.position} >= 0`),
    check("tiers_min_households", sql`${table.minHouseholds} >= 0`),
    check(
      "tiers_max_households",
      sql`${table.maxHouseholds} is null or ${table.maxHouseholds} >= ${table.minHouseholds}`,
    ),
    check("tiers_price_cents", sql`${table.priceCents} >= 0`),
    check("tiers_currency", sql`length(${table.currency}) = 3`),
  ],
);

export const existingContractChecks = sqliteTable(
  "existing_contract_checks",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id),
    householdId: text("household_id")
      .notNull()
      .references(() => households.id),
    method: text("method").notNull(),
    uploadR2Key: text("upload_r2_key"),
    uploadSha256: text("upload_sha256"),
    answers: text("answers", { mode: "json" }).$type<Record<string, unknown>>(),
    hasExistingContract: integer("has_existing_contract", { mode: "boolean" }),
    existingContractEndDate: text("existing_contract_end_date"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("existing_contract_checks_community_id_idx").on(table.communityId),
    index("existing_contract_checks_offer_household_idx").on(
      table.offerId,
      table.householdId,
    ),
    check(
      "existing_contract_checks_method",
      sql`${table.method} in ('upload', 'questionnaire')`,
    ),
  ],
);

export const commitments = sqliteTable(
  "commitments",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id),
    householdId: text("household_id")
      .notNull()
      .references(() => households.id),
    createdByMembershipId: text("created_by_membership_id")
      .notNull()
      .references(() => memberships.id),
    kind: text("kind").notNull(),
    targetTierId: text("target_tier_id").references(() => tiers.id),
    status: text("status").notNull(),
    startDate: text("start_date"),
    existingContractCheckId: text("existing_contract_check_id")
      .notNull()
      .references(() => existingContractChecks.id),
    lockedAt: optionalTs("locked_at"),
    createdAt: ts("created_at"),
    updatedAt: ts("updated_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("commitments_offer_household_unique")
      .on(table.offerId, table.householdId)
      .where(sql`${table.status} in ('open', 'locked')`),
    uniqueIndex("commitments_existing_contract_check_unique").on(
      table.existingContractCheckId,
    ),
    index("commitments_community_id_idx").on(table.communityId),
    index("commitments_offer_status_idx").on(table.offerId, table.status),
    check("commitments_kind", sql`${table.kind} in ('soft', 'hard')`),
    check(
      "commitments_status",
      sql`${table.status} in ('open', 'locked', 'canceled', 'withdrawn')`,
    ),
    check(
      "commitments_kind_status",
      sql`(
        (${table.kind} = 'hard' and ${table.status} in ('locked', 'canceled'))
        or
        (${table.kind} = 'soft' and ${table.status} in ('open', 'locked', 'canceled', 'withdrawn'))
      )`,
    ),
  ],
);

export const contracts = sqliteTable(
  "contracts",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    commitmentId: text("commitment_id")
      .notNull()
      .references(() => commitments.id),
    homeownerMembershipId: text("homeowner_membership_id")
      .notNull()
      .references(() => memberships.id),
    vendorId: text("vendor_id")
      .notNull()
      .references(() => vendors.id),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id),
    tierScheduleOfferId: text("tier_schedule_offer_id")
      .notNull()
      .references(() => offers.id),
    templateId: text("template_id")
      .notNull()
      .references(() => contractTemplates.id),
    templateVersion: integer("template_version").notNull(),
    pdfR2Key: text("pdf_r2_key").notNull(),
    // Exact rendered contract text hashed at signing time. R2 PDF storage is deferred.
    renderedBody: text("rendered_body"),
    sha256: text("sha256").notNull(),
    status: text("status").notNull().default("draft"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    uniqueIndex("contracts_commitment_id_unique").on(table.commitmentId),
    index("contracts_community_id_idx").on(table.communityId),
    check(
      "contracts_status",
      sql`${table.status} in ('draft', 'awaiting_signature', 'signed', 'void', 'ended')`,
    ),
    check(
      "contracts_tier_schedule_matches_offer",
      sql`${table.tierScheduleOfferId} = ${table.offerId}`,
    ),
  ],
);

export const signatureRecords = sqliteTable(
  "signature_records",
  {
    id: id(),
    contractId: text("contract_id")
      .notNull()
      .references(() => contracts.id),
    signerRole: text("signer_role").notNull(),
    signerUserId: text("signer_user_id")
      .notNull()
      .references(() => users.id),
    signerEmail: text("signer_email").notNull(),
    consentTextVersion: text("consent_text_version").notNull(),
    consentCheckedAt: ts("consent_checked_at"),
    contractSha256: text("contract_sha256").notNull(),
    signedAt: ts("signed_at"),
    ip: text("ip").notNull(),
    userAgent: text("user_agent").notNull(),
    provider: text("provider").notNull(),
    providerRef: text("provider_ref"),
  },
  (table) => [
    index("signature_records_contract_id_idx").on(table.contractId),
    uniqueIndex("signature_records_contract_role_unique").on(
      table.contractId,
      table.signerRole,
    ),
    check(
      "signature_records_signer_role",
      sql`${table.signerRole} in ('homeowner', 'vendor')`,
    ),
    check(
      "signature_records_provider",
      sql`${table.provider} in ('in_house', 'dropbox_sign')`,
    ),
    check(
      "signature_records_signer_email_lowercase",
      sql`${table.signerEmail} = lower(${table.signerEmail})`,
    ),
  ],
);

export const tierSnapshots = sqliteTable(
  "tier_snapshots",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id),
    tierId: text("tier_id")
      .notNull()
      .references(() => tiers.id),
    lockedHouseholdCount: integer("locked_household_count").notNull(),
    reason: text("reason").notNull(),
    causedByCommitmentId: text("caused_by_commitment_id").references(
      () => commitments.id,
    ),
    effectiveFrom: ts("effective_from"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("tier_snapshots_offer_effective_idx").on(
      table.offerId,
      table.effectiveFrom,
    ),
    index("tier_snapshots_community_id_idx").on(table.communityId),
    check(
      "tier_snapshots_locked_household_count",
      sql`${table.lockedHouseholdCount} >= 0`,
    ),
    check(
      "tier_snapshots_reason",
      sql`${table.reason} in ('commitment_locked', 'commitment_canceled', 'offer_withdrawn', 'manual')`,
    ),
  ],
);

export const cancellations = sqliteTable(
  "cancellations",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    commitmentId: text("commitment_id")
      .notNull()
      .references(() => commitments.id),
    requestedByMembershipId: text("requested_by_membership_id")
      .notNull()
      .references(() => memberships.id),
    effectiveDate: text("effective_date").notNull(),
    impactSummary: text("impact_summary", { mode: "json" })
      .$type<CancellationImpactSummary>()
      .notNull(),
    acknowledgementRequired: integer("acknowledgement_required", {
      mode: "boolean",
    }).notNull(),
    acknowledgedAt: optionalTs("acknowledged_at"),
    confirmedAt: optionalTs("confirmed_at"),
    status: text("status").notNull().default("previewed"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("cancellations_community_id_idx").on(table.communityId),
    index("cancellations_commitment_id_idx").on(table.commitmentId),
    check(
      "cancellations_status",
      sql`${table.status} in ('previewed', 'confirmed', 'effective', 'withdrawn')`,
    ),
  ],
);

export const paymentRecords = sqliteTable(
  "payment_records",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    contractId: text("contract_id")
      .notNull()
      .references(() => contracts.id),
    periodStart: text("period_start").notNull(),
    periodEnd: text("period_end"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("USD"),
    tierSnapshotId: text("tier_snapshot_id")
      .notNull()
      .references(() => tierSnapshots.id),
    methodNote: text("method_note"),
    recordedByUserId: text("recorded_by_user_id")
      .notNull()
      .references(() => users.id),
    recordedAt: ts("recorded_at"),
    homeownerConfirmedAt: optionalTs("homeowner_confirmed_at"),
    source: text("source").notNull(),
    stripeRef: text("stripe_ref"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("payment_records_community_id_idx").on(table.communityId),
    index("payment_records_contract_period_idx").on(
      table.contractId,
      table.periodStart,
    ),
    check("payment_records_amount_cents", sql`${table.amountCents} >= 0`),
    check("payment_records_currency", sql`length(${table.currency}) = 3`),
    check(
      "payment_records_source",
      sql`${table.source} in ('manual_offplatform', 'stripe')`,
    ),
  ],
);

export const announcements = sqliteTable(
  "announcements",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    authorMembershipId: text("author_membership_id")
      .notNull()
      .references(() => memberships.id),
    title: text("title").notNull(),
    body: text("body").notNull(),
    publishedAt: ts("published_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [index("announcements_community_id_idx").on(table.communityId)],
);

export const offerDiscussionPosts = sqliteTable(
  "offer_discussion_posts",
  {
    id: id(),
    communityId: text("community_id")
      .notNull()
      .references(() => communities.id),
    offerId: text("offer_id")
      .notNull()
      .references(() => offers.id),
    authorMembershipId: text("author_membership_id")
      .notNull()
      .references(() => memberships.id),
    body: text("body").notNull(),
    status: text("status").notNull().default("visible"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("offer_discussion_posts_community_id_idx").on(table.communityId),
    index("offer_discussion_posts_offer_id_idx").on(table.offerId),
    check(
      "offer_discussion_posts_status",
      sql`${table.status} in ('visible', 'hidden')`,
    ),
  ],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    communityId: text("community_id").references(() => communities.id),
    recipientUserId: text("recipient_user_id")
      .notNull()
      .references(() => users.id),
    event: text("event").notNull(),
    payload: text("payload", { mode: "json" })
      .$type<Record<string, unknown>>()
      .notNull(),
    channel: text("channel").notNull(),
    readAt: optionalTs("read_at"),
    emailStatus: text("email_status"),
    createdAt: ts("created_at"),
    deletedAt: optionalTs("deleted_at"),
  },
  (table) => [
    index("notifications_recipient_user_id_idx").on(table.recipientUserId),
    index("notifications_community_id_idx").on(table.communityId),
    check("notifications_channel", sql`${table.channel} in ('in_app', 'email')`),
    check(
      "notifications_email_status",
      sql`${table.emailStatus} is null or ${table.emailStatus} in ('queued', 'sent', 'failed')`,
    ),
  ],
);

export const auditLogs = sqliteTable(
  "audit_logs",
  {
    id: id(),
    actorUserId: text("actor_user_id").references(() => users.id),
    communityId: text("community_id").references(() => communities.id),
    action: text("action").notNull(),
    resourceType: text("resource_type").notNull(),
    resourceId: text("resource_id").notNull(),
    metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
    ip: text("ip"),
    createdAt: ts("created_at"),
  },
  (table) => [
    index("audit_logs_community_id_idx").on(table.communityId),
    index("audit_logs_resource_idx").on(table.resourceType, table.resourceId),
  ],
);

export type FeeConfig = {
  scenarios: Array<{
    scenario: string;
    payer: "homeowner" | "vendor" | "platform";
    type: "flat" | "percent";
    amount: number;
  }>;
};

export type CancellationImpactSummary = {
  homeowner_effect: string;
  group_count_before: number;
  group_count_after: number;
  tier_before_id: string;
  tier_after_id: string;
  price_before_cents: number;
  price_after_cents: number;
  price_changes_from: string;
  service_gap?: string;
};

/** Better Auth session rows. Mapped as the `session` model. */
export const sessions = sqliteTable(
  "sessions",
  {
    id: id(),
    expiresAt: ts("expires_at"),
    token: text("token").notNull(),
    createdAt: ts("created_at"),
    updatedAt: ts("updated_at"),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
  },
  (table) => [
    uniqueIndex("sessions_token_unique").on(table.token),
    index("sessions_user_id_idx").on(table.userId),
  ],
);

/** Better Auth account rows. Magic-link sign-in still writes a provider account. */
export const accounts = sqliteTable(
  "accounts",
  {
    id: id(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: optionalTs("access_token_expires_at"),
    refreshTokenExpiresAt: optionalTs("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: ts("created_at"),
    updatedAt: ts("updated_at"),
  },
  (table) => [
    index("accounts_user_id_idx").on(table.userId),
    uniqueIndex("accounts_provider_account_unique").on(
      table.providerId,
      table.accountId,
    ),
  ],
);

/** Better Auth verification rows, including single-use magic-link tokens. */
export const verifications = sqliteTable(
  "verifications",
  {
    id: id(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: ts("expires_at"),
    createdAt: ts("created_at"),
    updatedAt: ts("updated_at"),
  },
  (table) => [index("verifications_identifier_idx").on(table.identifier)],
);

/**
 * Simple magic-link rate-limit counters, keyed per email and per IP.
 * Window start is a UTC ISO timestamp; expired windows are replaced in place.
 */
export const magicLinkRateLimits = sqliteTable("magic_link_rate_limits", {
  id: id(),
  windowStartedAt: ts("window_started_at"),
  count: integer("count").notNull().default(0),
});

export const schemaTables = [
  "users",
  "communities",
  "households",
  "memberships",
  "resident_records",
  "resident_imports",
  "admin_change_events",
  "admin_concerns",
  "vendors",
  "vendor_users",
  "vendor_applications",
  "vendor_community_approvals",
  "categories",
  "offers",
  "tiers",
  "commitments",
  "existing_contract_checks",
  "contract_templates",
  "contracts",
  "signature_records",
  "tier_snapshots",
  "cancellations",
  "payment_records",
  "announcements",
  "offer_discussion_posts",
  "notifications",
  "audit_logs",
] as const;

export const authSchemaTables = [
  "sessions",
  "accounts",
  "verifications",
  "magic_link_rate_limits",
] as const;
