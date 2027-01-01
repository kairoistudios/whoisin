import { and, eq, isNull } from "drizzle-orm";
import {
  commitments,
  communities,
  contractTemplates,
  contracts,
  households,
  memberships,
  offers,
  signatureRecords,
  tiers,
  users,
  vendors,
} from "~/db/schema";
import type { AppDb } from "~/db/types";
import { writeAuditLog } from "./audit.server";
import { runAtomicStatements } from "./atomic.server";
import { assertAuthorized, authorize, notFound, type Actor } from "./authz";
import { renderContractDocument } from "./contract-render";
import {
  canSignContract,
  CONSENT_TEXT_VERSION,
  contractIsSignable,
  contractStorageKey,
  isContractStatus,
  PLACEHOLDER_TEMPLATE_BODY,
  type ContractStatus,
  type SignerRole,
} from "./contracts";
import { getMembership } from "./guards.server";
import { sha256Hex } from "./hash";
import { createId, nowIso } from "./ids";
import { getSignatureProvider } from "./signature";
import { isVendorApprovedForCommunity, isVendorUser } from "./vendors.server";

export type ContractView = {
  id: string;
  communityId: string;
  commitmentId: string;
  offerId: string;
  vendorId: string;
  homeownerMembershipId: string;
  templateId: string;
  templateVersion: number;
  pdfR2Key: string;
  renderedBody: string;
  sha256: string;
  status: ContractStatus;
  createdAt: string;
  signatures: Array<{
    id: string;
    signerRole: string;
    signerEmail: string;
    consentTextVersion: string;
    contractSha256: string;
    signedAt: string;
    provider: string;
  }>;
  canSign: boolean;
};

function badRequest(message: string): never {
  throw new Response(message, { status: 400 });
}

function isUniqueConstraint(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /UNIQUE/i.test(message);
}

async function assertContractHash(contract: {
  id: string;
  renderedBody: string | null;
  sha256: string;
}): Promise<void> {
  const exactHash = await sha256Hex(contract.renderedBody ?? "");
  if (exactHash !== contract.sha256) {
    console.error("contract content hash mismatch", { contractId: contract.id });
    badRequest("The stored contract content does not match its SHA-256.");
  }
}

function asContractStatus(value: string): ContractStatus {
  if (!isContractStatus(value)) {
    badRequest("Unknown contract status.");
  }
  return value;
}

async function loadContract(db: AppDb, contractId: string) {
  return (
    (await db
      .select()
      .from(contracts)
      .where(and(eq(contracts.id, contractId), isNull(contracts.deletedAt)))
      .get()) ?? null
  );
}

async function loadLiveTiers(db: AppDb, offerId: string) {
  const rows = await db
    .select()
    .from(tiers)
    .where(and(eq(tiers.offerId, offerId), isNull(tiers.deletedAt)));
  return rows.sort((a, b) => a.position - b.position);
}

type ContractReadAccess = {
  membership: Awaited<ReturnType<typeof getMembership>>;
  vendorUser: boolean;
};

type ContractSignDecision =
  | {
      allowed: true;
      signerRole: SignerRole;
      membership: NonNullable<Awaited<ReturnType<typeof getMembership>>>;
    }
  | {
      allowed: false;
      status: 403 | 404;
    };

async function loadCommitmentForContract(
  db: AppDb,
  contract: typeof contracts.$inferSelect,
) {
  return (
    (await db
      .select()
      .from(commitments)
      .where(and(eq(commitments.id, contract.commitmentId), isNull(commitments.deletedAt)))
      .get()) ?? null
  );
}

function householdOwnsCommitment(
  membership: NonNullable<Awaited<ReturnType<typeof getMembership>>>,
  commitment: typeof commitments.$inferSelect,
) {
  return (
    membership.status === "approved" &&
    Boolean(membership.householdId) &&
    membership.householdId === commitment.householdId
  );
}

/** Read access: owning household, community admin, approved vendor, or platform team. */
async function authorizeContractRead(
  db: AppDb,
  actor: Actor,
  contract: typeof contracts.$inferSelect,
  action: "contract.read" | "contract.download",
): Promise<ContractReadAccess> {
  const membership = await getMembership(db, contract.communityId, actor.userId);
  const vendorUser = await isVendorUser(db, contract.vendorId, actor.userId);

  if (actor.platformRole === "platform_team") {
    assertAuthorized(actor, action, { communityId: contract.communityId, membership });
    return { membership, vendorUser };
  }

  if (vendorUser) {
    const approved = await isVendorApprovedForCommunity(
      db,
      contract.communityId,
      contract.vendorId,
    );
    if (!approved) {
      notFound();
    }
    assertAuthorized(actor, action, {
      communityId: contract.communityId,
      vendorUser: true,
    });
    return { membership, vendorUser };
  }

  if (!membership) {
    notFound();
  }
  if (membership.status !== "approved") {
    throw new Response("Forbidden", { status: 403 });
  }

  const commitment = await loadCommitmentForContract(db, contract);
  const ownHousehold = Boolean(
    commitment && householdOwnsCommitment(membership, commitment),
  );
  const adminRead = membership.role === "admin";

  if (!ownHousehold && !adminRead) {
    notFound();
  }
  assertAuthorized(actor, action, {
    communityId: contract.communityId,
    membership,
  });
  return { membership, vendorUser };
}

/**
 * Sign access is separate from read access. Only an approved member of the
 * household that owns the commitment may sign. Platform team, community admin,
 * and vendor readers get 403. Other households get 404.
 */
async function decideContractSignAccess(
  db: AppDb,
  actor: Actor,
  contract: typeof contracts.$inferSelect,
): Promise<ContractSignDecision> {
  const membership = await getMembership(db, contract.communityId, actor.userId);
  const vendorUser = await isVendorUser(db, contract.vendorId, actor.userId);
  const commitment = await loadCommitmentForContract(db, contract);
  if (!commitment || commitment.communityId !== contract.communityId) {
    return { allowed: false, status: 404 };
  }

  if (membership && householdOwnsCommitment(membership, commitment)) {
    if (membership.role !== "homeowner") {
      return { allowed: false, status: 403 };
    }
    if (!authorize(actor, "contract.sign", { communityId: contract.communityId, membership })) {
      return { allowed: false, status: 403 };
    }
    const signerRole: SignerRole = membership.role;
    return { allowed: true, signerRole, membership };
  }

  if (actor.platformRole === "platform_team") {
    return { allowed: false, status: 403 };
  }
  if (vendorUser) {
    const approved = await isVendorApprovedForCommunity(
      db,
      contract.communityId,
      contract.vendorId,
    );
    return { allowed: false, status: approved ? 403 : 404 };
  }
  if (!membership) {
    return { allowed: false, status: 404 };
  }
  if (membership.status !== "approved" || membership.role === "admin") {
    return { allowed: false, status: 403 };
  }
  return { allowed: false, status: 404 };
}

function denySign(decision: Extract<ContractSignDecision, { allowed: false }>): never {
  throw new Response(decision.status === 403 ? "Forbidden" : "Not found", {
    status: decision.status,
  });
}

async function actorCanSignContract(
  db: AppDb,
  actor: Actor,
  contract: typeof contracts.$inferSelect,
): Promise<boolean> {
  const decision = await decideContractSignAccess(db, actor, contract);
  if (!decision.allowed) {
    return false;
  }
  const commitment = await loadCommitmentForContract(db, contract);
  return contractIsSignable({
    contractStatus: contract.status,
    commitmentStatus: commitment?.status,
  });
}

async function renderForCommitment(
  db: AppDb,
  commitment: typeof commitments.$inferSelect,
) {
  const offer = await db
    .select()
    .from(offers)
    .where(and(eq(offers.id, commitment.offerId), isNull(offers.deletedAt)))
    .get();
  if (!offer) {
    badRequest("The offer for this contract is missing.");
  }
  const template = await db
    .select()
    .from(contractTemplates)
    .where(
      and(
        eq(contractTemplates.id, offer.contractTemplateId),
        isNull(contractTemplates.deletedAt),
      ),
    )
    .get();
  if (!template) {
    badRequest("The contract template for this offer is missing.");
  }
  const community = await db
    .select()
    .from(communities)
    .where(and(eq(communities.id, commitment.communityId), isNull(communities.deletedAt)))
    .get();
  const vendor = await db
    .select()
    .from(vendors)
    .where(and(eq(vendors.id, offer.vendorId), isNull(vendors.deletedAt)))
    .get();
  const household = await db
    .select()
    .from(households)
    .where(and(eq(households.id, commitment.householdId), isNull(households.deletedAt)))
    .get();
  const membership = await db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.id, commitment.createdByMembershipId),
        isNull(memberships.deletedAt),
      ),
    )
    .get();
  if (!community || !vendor || !household || !membership) {
    badRequest("Contract parties could not be loaded.");
  }
  const homeowner = await db
    .select()
    .from(users)
    .where(and(eq(users.id, membership.userId), isNull(users.deletedAt)))
    .get();
  if (!homeowner) {
    badRequest("The homeowner for this contract is missing.");
  }
  const schedule = await loadLiveTiers(db, offer.id);
  if (schedule.length === 0) {
    badRequest("This offer has no tier schedule.");
  }

  const renderedBody = renderContractDocument({
    templateId: template.id,
    templateVersion: template.version,
    templateBody: template.body?.trim() || PLACEHOLDER_TEMPLATE_BODY,
    legalReviewStatus: template.legalReviewStatus,
    communityId: community.id,
    communityName: community.name,
    offerId: offer.id,
    offerTitle: offer.title,
    vendorId: vendor.id,
    vendorName: vendor.businessName,
    householdId: household.id,
    householdAddress: household.normalizedAddress,
    homeownerMembershipId: membership.id,
    homeownerName: homeowner.name,
    homeownerEmail: homeowner.email,
    commitmentId: commitment.id,
    commitmentKind: commitment.kind,
    startDate: commitment.startDate,
    tiers: schedule.map((tier) => ({
      position: tier.position,
      minHouseholds: tier.minHouseholds,
      maxHouseholds: tier.maxHouseholds,
      priceCents: tier.priceCents,
      currency: tier.currency,
      priceUnit: tier.priceUnit,
      serviceLevel: tier.serviceLevel,
      duration: tier.duration,
      serviceModel: tier.serviceModel,
    })),
  });
  const sha256 = await sha256Hex(renderedBody);
  return { offer, template, renderedBody, sha256 };
}

async function persistRenderedBody(
  db: AppDb,
  contract: typeof contracts.$inferSelect,
  renderedBody: string,
  sha256: string,
) {
  if (contract.status === "signed" || contract.status === "ended") {
    return contract;
  }
  if (contract.renderedBody === renderedBody && contract.sha256 === sha256) {
    return contract;
  }
  await db
    .update(contracts)
    .set({ renderedBody, sha256 })
    .where(eq(contracts.id, contract.id));
  return { ...contract, renderedBody, sha256 };
}

/**
 * Create the contract for a locked commitment. Hard commitments lock on create
 * and soft commitments lock through the step 4 path; this does not recount.
 */
export async function ensureContractForLockedCommitment(
  db: AppDb,
  input: { communityId: string; commitmentId: string },
) {
  const commitment = await db
    .select()
    .from(commitments)
    .where(and(eq(commitments.id, input.commitmentId), isNull(commitments.deletedAt)))
    .get();
  if (!commitment || commitment.communityId !== input.communityId) {
    notFound();
  }
  if (commitment.status !== "locked") {
    badRequest("A contract is created only after the commitment is locked.");
  }

  const existing = await db
    .select()
    .from(contracts)
    .where(
      and(eq(contracts.commitmentId, commitment.id), isNull(contracts.deletedAt)),
    )
    .get();
  if (existing) {
    if (!existing.renderedBody && canSignContract(existing.status)) {
      const rendered = await renderForCommitment(db, commitment);
      return persistRenderedBody(db, existing, rendered.renderedBody, rendered.sha256);
    }
    return existing;
  }

  const rendered = await renderForCommitment(db, commitment);
  const id = createId();
  const now = nowIso();
  try {
    await db.insert(contracts).values({
      id,
      communityId: commitment.communityId,
      commitmentId: commitment.id,
      homeownerMembershipId: commitment.createdByMembershipId,
      vendorId: rendered.offer.vendorId,
      offerId: rendered.offer.id,
      tierScheduleOfferId: rendered.offer.id,
      templateId: rendered.template.id,
      templateVersion: rendered.template.version,
      pdfR2Key: contractStorageKey(commitment.communityId, id),
      renderedBody: rendered.renderedBody,
      sha256: rendered.sha256,
      status: "awaiting_signature",
      createdAt: now,
    });
  } catch (error) {
    const raced = await db
      .select()
      .from(contracts)
      .where(eq(contracts.commitmentId, commitment.id))
      .get();
    if (raced) {
      return raced;
    }
    throw error;
  }

  await writeAuditLog(db, {
    communityId: commitment.communityId,
    action: "contract.created",
    resourceType: "contract",
    resourceId: id,
    metadata: {
      commitment_id: commitment.id,
      template_id: rendered.template.id,
      template_version: rendered.template.version,
      r2: "deferred",
    },
  });

  const created = await loadContract(db, id);
  if (!created) {
    badRequest("The contract could not be created.");
  }
  return created;
}

export async function getContractIdForCommitment(
  db: AppDb,
  commitmentId: string,
): Promise<string | null> {
  const row = await db
    .select()
    .from(contracts)
    .where(and(eq(contracts.commitmentId, commitmentId), isNull(contracts.deletedAt)))
    .get();
  return row?.id ?? null;
}

export async function getContractForActor(
  db: AppDb,
  actor: Actor,
  communityId: string,
  contractId: string,
  options: { auditView?: boolean; ip?: string | null } = {},
): Promise<ContractView> {
  const contract = await loadContract(db, contractId);
  if (!contract || contract.communityId !== communityId) {
    notFound();
  }
  await authorizeContractRead(db, actor, contract, "contract.read");

  let current = contract;
  if (!current.renderedBody) {
    const commitment = await db
      .select()
      .from(commitments)
      .where(eq(commitments.id, current.commitmentId))
      .get();
    if (!commitment) {
      notFound();
    }
    const rendered = await renderForCommitment(db, commitment);
    if (current.status === "signed" || current.status === "ended") {
      current = { ...current, renderedBody: rendered.renderedBody };
    } else {
      current = await persistRenderedBody(
        db,
        current,
        rendered.renderedBody,
        rendered.sha256,
      );
    }
  }

  await assertContractHash(current);

  const signatures = await db
    .select()
    .from(signatureRecords)
    .where(eq(signatureRecords.contractId, current.id));

  if (options.auditView) {
    await writeAuditLog(db, {
      actorUserId: actor.userId,
      communityId,
      action: "contract.viewed",
      resourceType: "contract",
      resourceId: current.id,
      ip: options.ip,
      metadata: { sha256: current.sha256, r2: "deferred" },
    });
  }

  return {
    id: current.id,
    communityId: current.communityId,
    commitmentId: current.commitmentId,
    offerId: current.offerId,
    vendorId: current.vendorId,
    homeownerMembershipId: current.homeownerMembershipId,
    templateId: current.templateId,
    templateVersion: current.templateVersion,
    pdfR2Key: current.pdfR2Key,
    renderedBody: current.renderedBody ?? "",
    sha256: current.sha256,
    status: asContractStatus(current.status),
    createdAt: current.createdAt,
    signatures: signatures.map((row) => ({
      id: row.id,
      signerRole: row.signerRole,
      signerEmail: row.signerEmail,
      consentTextVersion: row.consentTextVersion,
      contractSha256: row.contractSha256,
      signedAt: row.signedAt,
      provider: row.provider,
    })),
    canSign: await actorCanSignContract(db, actor, current),
  };
}

export async function downloadContractDocument(
  db: AppDb,
  actor: Actor,
  communityId: string,
  contractId: string,
  ip?: string | null,
) {
  const view = await getContractForActor(db, actor, communityId, contractId);
  const contract = await loadContract(db, contractId);
  if (!contract) {
    notFound();
  }
  await authorizeContractRead(db, actor, contract, "contract.download");
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId,
    action: "file.download",
    resourceType: "contract",
    resourceId: contractId,
    ip,
    metadata: { sha256: view.sha256, storage_key: view.pdfR2Key, r2: "deferred" },
  });
  return view;
}

export async function signContract(
  db: AppDb,
  actor: Actor,
  input: {
    communityId: string;
    contractId: string;
    consent: boolean;
    consentTextVersion: string;
    contractSha256: string;
    ip: string;
    userAgent: string;
  },
) {
  const contract = await loadContract(db, input.contractId);
  if (!contract || contract.communityId !== input.communityId) {
    notFound();
  }
  const signDecision = await decideContractSignAccess(db, actor, contract);
  if (!signDecision.allowed) {
    denySign(signDecision);
  }

  if (!input.consent) {
    badRequest("Electronic signature consent is required.");
  }
  if (input.consentTextVersion !== CONSENT_TEXT_VERSION) {
    badRequest("Consent text version does not match.");
  }
  if (contract.status === "signed") {
    badRequest("This contract is already signed.");
  }
  if (!canSignContract(contract.status)) {
    badRequest("This contract cannot be signed.");
  }

  const commitment = await loadCommitmentForContract(db, contract);
  if (
    !commitment ||
    !contractIsSignable({
      contractStatus: contract.status,
      commitmentStatus: commitment.status,
    })
  ) {
    badRequest("Only a locked commitment can be signed.");
  }

  let current = contract;
  if (!current.renderedBody) {
    const rendered = await renderForCommitment(db, commitment);
    current = await persistRenderedBody(
      db,
      current,
      rendered.renderedBody,
      rendered.sha256,
    );
  }

  await assertContractHash(current);
  if (input.contractSha256.toLowerCase() !== current.sha256) {
    badRequest("The signed content hash does not match the contract.");
  }

  const existingRoleSignature = await db
    .select()
    .from(signatureRecords)
    .where(
      and(
        eq(signatureRecords.contractId, current.id),
        eq(signatureRecords.signerRole, signDecision.signerRole),
      ),
    )
    .get();
  if (existingRoleSignature) {
    badRequest("This contract is already signed.");
  }

  const now = nowIso();
  const provider = getSignatureProvider(db);
  const signatureId = createId();
  const auditId = createId();
  const userAgent = input.userAgent || "unknown";
  try {
    const results = await runAtomicStatements(db, [
      {
        sql: `INSERT INTO signature_records (
          id, contract_id, signer_role, signer_user_id, signer_email,
          consent_text_version, consent_checked_at, contract_sha256, signed_at,
          ip, user_agent, provider, provider_ref
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          signatureId,
          current.id,
          signDecision.signerRole,
          actor.userId,
          actor.email.toLowerCase(),
          CONSENT_TEXT_VERSION,
          now,
          current.sha256,
          now,
          input.ip,
          userAgent,
          provider.name,
          null,
        ],
      },
      {
        sql: `UPDATE contracts
              SET status = 'signed'
              WHERE id = ? AND status = ? AND deleted_at IS NULL`,
        params: [current.id, current.status],
      },
      {
        sql: `INSERT INTO audit_logs (
          id, actor_user_id, community_id, action, resource_type, resource_id,
          metadata, ip, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        params: [
          auditId,
          actor.userId,
          input.communityId,
          "contract.sign",
          "contract",
          current.id,
          JSON.stringify({
            signature_record_id: signatureId,
            contract_sha256: current.sha256,
            consent_text_version: CONSENT_TEXT_VERSION,
            provider: provider.name,
          }),
          input.ip,
          now,
        ],
      },
    ]);
    if ((results[0]?.changes ?? 0) < 1 || (results[1]?.changes ?? 0) < 1) {
      badRequest("This contract is already signed.");
    }
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    if (isUniqueConstraint(error)) {
      badRequest("This contract is already signed.");
    }
    throw error;
  }

  return {
    contractId: current.id,
    signatureRecordId: signatureId,
    sha256: current.sha256,
    signedAt: now,
  };
}

export async function listContractsForOffer(
  db: AppDb,
  actor: Actor,
  communityId: string,
  offerId: string,
) {
  const offer = await db
    .select()
    .from(offers)
    .where(and(eq(offers.id, offerId), isNull(offers.deletedAt)))
    .get();
  if (!offer || offer.communityId !== communityId) {
    notFound();
  }
  const membership = await getMembership(db, communityId, actor.userId);
  const vendorUser = await isVendorUser(db, offer.vendorId, actor.userId);
  if (actor.platformRole !== "platform_team") {
    if (vendorUser) {
      const approved = await isVendorApprovedForCommunity(
        db,
        communityId,
        offer.vendorId,
      );
      if (!approved) {
        notFound();
      }
    } else if (!membership || membership.status !== "approved") {
      if (!membership) {
        notFound();
      }
      throw new Response("Forbidden", { status: 403 });
    }
  }

  const rows = await db
    .select()
    .from(contracts)
    .where(
      and(
        eq(contracts.offerId, offerId),
        eq(contracts.communityId, communityId),
        isNull(contracts.deletedAt),
      ),
    );

  if (actor.platformRole === "platform_team") {
    return rows;
  }
  if (vendorUser) {
    return rows.filter((row) => row.vendorId === offer.vendorId);
  }
  if (membership?.role === "admin") {
    return rows;
  }
  return rows.filter((row) => row.homeownerMembershipId === membership?.id);
}
