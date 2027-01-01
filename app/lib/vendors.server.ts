import { and, eq, isNull } from "drizzle-orm";
import {
  auditLogs,
  vendorApplications,
  vendorCommunityApprovals,
  vendorUsers,
  vendors,
} from "~/db/schema";
import type { AppDb } from "~/db/types";
import { writeAuditLog } from "./audit.server";
import { assertAuthorized, notFound, type Actor } from "./authz";
import { getMembership, requireCommunityAccess } from "./guards.server";
import { randomToken, sha256Hex } from "./hash";
import { createId, nowIso } from "./ids";
import { normalizeEmail } from "./normalize";

export async function listVendorIdsForUser(db: AppDb, userId: string): Promise<string[]> {
  const rows = await db
    .select()
    .from(vendorUsers)
    .where(and(eq(vendorUsers.userId, userId), isNull(vendorUsers.deletedAt)));
  return rows.map((row) => row.vendorId);
}

export async function isVendorUser(
  db: AppDb,
  vendorId: string,
  userId: string,
): Promise<boolean> {
  const row = await db
    .select()
    .from(vendorUsers)
    .where(
      and(
        eq(vendorUsers.vendorId, vendorId),
        eq(vendorUsers.userId, userId),
        isNull(vendorUsers.deletedAt),
      ),
    )
    .get();
  return Boolean(row);
}

export async function requireVendorAccess(
  db: AppDb,
  actor: Actor,
  vendorId: string,
  action: "vendor.read" | "vendor.manage" | "vendor.community_request",
) {
  const vendor = await db
    .select()
    .from(vendors)
    .where(and(eq(vendors.id, vendorId), isNull(vendors.deletedAt)))
    .get();
  if (!vendor) {
    notFound();
  }
  const vendorUser = await isVendorUser(db, vendorId, actor.userId);
  if (actor.platformRole !== "platform_team" && !vendorUser) {
    notFound();
  }
  assertAuthorized(actor, action, { vendorUser });
  return vendor;
}

export async function listVendorsForActor(db: AppDb, actor: Actor) {
  if (actor.platformRole === "platform_team") {
    assertAuthorized(actor, "vendor.review");
    return db.select().from(vendors).where(isNull(vendors.deletedAt));
  }
  const ids = await listVendorIdsForUser(db, actor.userId);
  if (ids.length === 0) {
    return [];
  }
  const rows = await db.select().from(vendors).where(isNull(vendors.deletedAt));
  return rows.filter((row) => ids.includes(row.id));
}

export async function listVendorApplications(db: AppDb, actor: Actor) {
  assertAuthorized(actor, "vendor.review");
  return db
    .select()
    .from(vendorApplications)
    .where(isNull(vendorApplications.deletedAt));
}

export async function submitVendorRequest(
  db: AppDb,
  actor: Actor,
  input: {
    businessName: string;
    services: string[];
    serviceArea: string;
    contactEmail: string;
  },
) {
  assertAuthorized(actor, "vendor.apply");
  const contactEmail = normalizeEmail(input.contactEmail);
  if (contactEmail !== actor.email) {
    throw new Response("Contact email must match the signed-in account.", {
      status: 400,
    });
  }

  const now = nowIso();
  const vendorId = createId();
  const applicationId = createId();
  await db.insert(vendors).values({
    id: vendorId,
    businessName: input.businessName,
    serviceArea: input.serviceArea,
    platformReviewStatus: "pending",
    createdAt: now,
  });
  await db.insert(vendorUsers).values({
    id: createId(),
    vendorId,
    userId: actor.userId,
    createdAt: now,
  });
  await db.insert(vendorApplications).values({
    id: applicationId,
    vendorId,
    source: "request",
    services: input.services,
    serviceArea: input.serviceArea,
    contactEmail,
    status: "submitted",
    createdAt: now,
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action: "vendor.application_submitted",
    resourceType: "vendor_application",
    resourceId: applicationId,
    metadata: { source: "request", vendor_id: vendorId },
  });
  return { vendorId, applicationId };
}

export async function createVendorInvite(
  db: AppDb,
  actor: Actor,
  input: { contactEmail: string; services: string[]; serviceArea: string },
) {
  assertAuthorized(actor, "vendor.review");
  const token = randomToken();
  const applicationId = createId();
  await db.insert(vendorApplications).values({
    id: applicationId,
    vendorId: null,
    source: "preapproved_invite",
    inviteTokenHash: await sha256Hex(token),
    services: input.services,
    serviceArea: input.serviceArea,
    contactEmail: normalizeEmail(input.contactEmail),
    status: "submitted",
    createdAt: nowIso(),
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action: "vendor.invite_created",
    resourceType: "vendor_application",
    resourceId: applicationId,
    metadata: { source: "preapproved_invite" },
  });
  return { applicationId, token };
}

export async function getInviteByToken(db: AppDb, token: string) {
  const hash = await sha256Hex(token);
  const row = await db
    .select()
    .from(vendorApplications)
    .where(
      and(
        eq(vendorApplications.inviteTokenHash, hash),
        eq(vendorApplications.source, "preapproved_invite"),
        isNull(vendorApplications.deletedAt),
      ),
    )
    .get();
  return row ?? null;
}

export async function claimVendorInvite(
  db: AppDb,
  actor: Actor,
  input: { token: string; businessName: string },
) {
  assertAuthorized(actor, "vendor.invite");
  const application = await getInviteByToken(db, input.token);
  if (!application) {
    notFound();
  }
  if (application.vendorId || application.status === "approved") {
    throw new Response("This invite has already been used.", { status: 400 });
  }
  if (application.status === "rejected") {
    throw new Response("This invite is no longer valid.", { status: 400 });
  }
  if (normalizeEmail(application.contactEmail) !== actor.email) {
    throw new Response("Sign in with the invited email address.", { status: 403 });
  }

  const inviteAudit = await db
    .select()
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.action, "vendor.invite_created"),
        eq(auditLogs.resourceId, application.id),
      ),
    )
    .get();
  const issuerId = inviteAudit?.actorUserId;
  if (!issuerId) {
    throw new Response("This invite is missing its issuer.", { status: 400 });
  }

  const now = nowIso();
  const vendorId = createId();
  await db.insert(vendors).values({
    id: vendorId,
    businessName: input.businessName,
    serviceArea: application.serviceArea,
    platformReviewStatus: "approved",
    reviewedBy: issuerId,
    reviewedAt: now,
    createdAt: now,
  });
  await db.insert(vendorUsers).values({
    id: createId(),
    vendorId,
    userId: actor.userId,
    createdAt: now,
  });
  await db
    .update(vendorApplications)
    .set({ vendorId, status: "approved" })
    .where(eq(vendorApplications.id, application.id));
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action: "vendor.invite_claimed",
    resourceType: "vendor",
    resourceId: vendorId,
    metadata: { application_id: application.id, source: "preapproved_invite" },
  });
  return { vendorId, applicationId: application.id };
}

export async function reviewVendorApplication(
  db: AppDb,
  actor: Actor,
  input: { applicationId: string; decision: "in_review" | "approved" | "rejected" },
) {
  assertAuthorized(actor, "vendor.review");
  const application = await db
    .select()
    .from(vendorApplications)
    .where(
      and(
        eq(vendorApplications.id, input.applicationId),
        isNull(vendorApplications.deletedAt),
      ),
    )
    .get();
  if (!application) {
    notFound();
  }
  if (application.source === "preapproved_invite" && !application.vendorId) {
    throw new Response("The invited vendor must claim the invite first.", {
      status: 400,
    });
  }
  if (application.status === "approved" || application.status === "rejected") {
    throw new Response("This application has already been decided.", { status: 400 });
  }

  const now = nowIso();
  await db
    .update(vendorApplications)
    .set({ status: input.decision })
    .where(eq(vendorApplications.id, application.id));

  if (application.vendorId && input.decision !== "in_review") {
    await db
      .update(vendors)
      .set({
        platformReviewStatus: input.decision,
        reviewedBy: actor.userId,
        reviewedAt: now,
      })
      .where(eq(vendors.id, application.vendorId));
  }

  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action:
      input.decision === "approved"
        ? "vendor.application_approved"
        : input.decision === "rejected"
          ? "vendor.application_rejected"
          : "vendor.application_in_review",
    resourceType: "vendor_application",
    resourceId: application.id,
  });
}

export async function updateVendorProfile(
  db: AppDb,
  actor: Actor,
  input: { vendorId: string; businessName: string; serviceArea: string },
) {
  await requireVendorAccess(db, actor, input.vendorId, "vendor.manage");
  await db
    .update(vendors)
    .set({
      businessName: input.businessName,
      serviceArea: input.serviceArea,
    })
    .where(eq(vendors.id, input.vendorId));
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action: "vendor.profile_updated",
    resourceType: "vendor",
    resourceId: input.vendorId,
  });
}

export async function requestCommunityApproval(
  db: AppDb,
  actor: Actor,
  input: { vendorId: string; communityId: string },
) {
  const vendor = await requireVendorAccess(
    db,
    actor,
    input.vendorId,
    "vendor.community_request",
  );
  if (vendor.platformReviewStatus !== "approved") {
    throw new Response("The platform team must approve the vendor first.", {
      status: 400,
    });
  }

  const existing = await db
    .select()
    .from(vendorCommunityApprovals)
    .where(
      and(
        eq(vendorCommunityApprovals.communityId, input.communityId),
        eq(vendorCommunityApprovals.vendorId, input.vendorId),
        isNull(vendorCommunityApprovals.deletedAt),
      ),
    )
    .get();
  if (existing) {
    return existing;
  }

  const id = createId();
  await db.insert(vendorCommunityApprovals).values({
    id,
    communityId: input.communityId,
    vendorId: input.vendorId,
    status: "pending",
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "vendor.community_requested",
    resourceType: "vendor_community_approval",
    resourceId: id,
  });
  return { id, status: "pending" as const };
}

export async function listCommunityVendorApprovals(
  db: AppDb,
  actor: Actor,
  communityId: string,
) {
  await requireCommunityAccess(db, actor, communityId, "vendor.community_approve");
  const approvals = await db
    .select()
    .from(vendorCommunityApprovals)
    .where(
      and(
        eq(vendorCommunityApprovals.communityId, communityId),
        isNull(vendorCommunityApprovals.deletedAt),
      ),
    );
  const approvedVendors = await db
    .select()
    .from(vendors)
    .where(
      and(eq(vendors.platformReviewStatus, "approved"), isNull(vendors.deletedAt)),
    );
  return { approvals, approvedVendors };
}

export async function decideCommunityVendor(
  db: AppDb,
  actor: Actor,
  input: {
    communityId: string;
    vendorId: string;
    decision: "approved" | "rejected" | "revoked";
  },
) {
  const membership = await requireCommunityAccess(
    db,
    actor,
    input.communityId,
    "vendor.community_approve",
  );
  const vendor = await db
    .select()
    .from(vendors)
    .where(and(eq(vendors.id, input.vendorId), isNull(vendors.deletedAt)))
    .get();
  if (!vendor) {
    notFound();
  }
  if (vendor.platformReviewStatus !== "approved") {
    throw new Response("Only platform-approved vendors can be decided for a community.", {
      status: 400,
    });
  }

  const decidedBy =
    membership?.id ??
    (await getMembership(db, input.communityId, actor.userId))?.id ??
    null;
  const now = nowIso();
  const existing = await db
    .select()
    .from(vendorCommunityApprovals)
    .where(
      and(
        eq(vendorCommunityApprovals.communityId, input.communityId),
        eq(vendorCommunityApprovals.vendorId, input.vendorId),
        isNull(vendorCommunityApprovals.deletedAt),
      ),
    )
    .get();

  if (existing) {
    await db
      .update(vendorCommunityApprovals)
      .set({
        status: input.decision,
        decidedBy,
        decidedAt: now,
      })
      .where(eq(vendorCommunityApprovals.id, existing.id));
    await writeAuditLog(db, {
      actorUserId: actor.userId,
      communityId: input.communityId,
      action: `vendor.community_${input.decision}`,
      resourceType: "vendor_community_approval",
      resourceId: existing.id,
    });
    return existing.id;
  }

  const id = createId();
  await db.insert(vendorCommunityApprovals).values({
    id,
    communityId: input.communityId,
    vendorId: input.vendorId,
    status: input.decision,
    decidedBy,
    decidedAt: now,
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: `vendor.community_${input.decision}`,
    resourceType: "vendor_community_approval",
    resourceId: id,
  });
  return id;
}

export async function isVendorApprovedForCommunity(
  db: AppDb,
  communityId: string,
  vendorId: string,
): Promise<boolean> {
  const row = await db
    .select()
    .from(vendorCommunityApprovals)
    .where(
      and(
        eq(vendorCommunityApprovals.communityId, communityId),
        eq(vendorCommunityApprovals.vendorId, vendorId),
        eq(vendorCommunityApprovals.status, "approved"),
        isNull(vendorCommunityApprovals.deletedAt),
      ),
    )
    .get();
  return Boolean(row);
}
