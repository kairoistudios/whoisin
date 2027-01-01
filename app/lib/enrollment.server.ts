import { and, eq, isNull } from "drizzle-orm";
import {
  adminChangeEvents,
  adminConcerns,
  communities,
  households,
  memberships,
  residentImports,
  residentRecords,
  users,
} from "~/db/schema";
import type { AppDb } from "~/db/types";
import { writeAuditLog } from "./audit.server";
import { assertAuthorized, type Actor } from "./authz";
import { FINANCIAL_IMPLICATIONS_VERSION } from "./financial";
import { getMembership } from "./guards.server";
import { createId, nowIso } from "./ids";
import { normalizeAddress, normalizeEmail, normalizeName } from "./normalize";

export type EnrollmentInput = {
  communityId: string;
  name: string;
  address: string;
  email: string;
  phone?: string;
  agreed: boolean;
};

export async function enrollHomeowner(
  db: AppDb,
  actor: Actor,
  input: EnrollmentInput,
) {
  assertAuthorized(actor, "membership.request");
  if (!input.agreed) {
    throw Object.assign(new Error("You must agree to the financial implications."), {
      status: 400,
    });
  }

  const community = await db
    .select()
    .from(communities)
    .where(and(eq(communities.id, input.communityId), isNull(communities.deletedAt)))
    .get();
  if (!community || community.status !== "active") {
    throw Object.assign(new Error("Community is not open for enrollment."), {
      status: 404,
    });
  }

  const email = normalizeEmail(input.email);
  if (email !== actor.email) {
    throw Object.assign(
      new Error("Enrollment email must match the signed-in account."),
      { status: 400 },
    );
  }

  const existing = await getMembership(db, community.id, actor.userId);
  if (existing) {
    return existing;
  }

  const normalizedName = normalizeName(input.name);
  const normalizedAddress = normalizeAddress(input.address);
  const now = nowIso();

  if (input.name.trim()) {
    await db
      .update(users)
      .set({
        name: input.name.trim(),
        phone: input.phone?.trim() || null,
        updatedAt: now,
      })
      .where(eq(users.id, actor.userId));
  }

  let household = await db
    .select()
    .from(households)
    .where(
      and(
        eq(households.communityId, community.id),
        eq(households.normalizedAddress, normalizedAddress),
        isNull(households.deletedAt),
      ),
    )
    .get();

  if (!household) {
    const householdId = createId();
    await db.insert(households).values({
      id: householdId,
      communityId: community.id,
      normalizedAddress,
      createdAt: now,
    });
    household = {
      id: householdId,
      communityId: community.id,
      normalizedAddress,
      createdAt: now,
      deletedAt: null,
    };
  }

  const match = await db
    .select()
    .from(residentRecords)
    .where(
      and(
        eq(residentRecords.communityId, community.id),
        eq(residentRecords.normalizedName, normalizedName),
        eq(residentRecords.normalizedAddress, normalizedAddress),
        eq(residentRecords.normalizedEmail, email),
        isNull(residentRecords.deletedAt),
      ),
    )
    .get();

  const membershipId = createId();
  const approved = Boolean(match);
  await db.insert(memberships).values({
    id: membershipId,
    communityId: community.id,
    userId: actor.userId,
    householdId: household.id,
    role: "homeowner",
    status: approved ? "approved" : "pending",
    approvalSource: approved ? "auto_match" : null,
    matchedResidentRecordId: match?.id ?? null,
    financialImplicationsAgreedAt: now,
    financialImplicationsVersion: FINANCIAL_IMPLICATIONS_VERSION,
    decidedAt: approved ? now : null,
    createdAt: now,
  });

  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: community.id,
    action: approved ? "membership.auto_match" : "membership.pending",
    resourceType: "membership",
    resourceId: membershipId,
    metadata: { approval_source: approved ? "auto_match" : null },
  });

  return {
    id: membershipId,
    communityId: community.id,
    userId: actor.userId,
    householdId: household.id,
    role: "homeowner" as const,
    status: approved ? ("approved" as const) : ("pending" as const),
  };
}

export async function listPendingMemberships(
  db: AppDb,
  actor: Actor,
  communityId: string,
) {
  const membership = await getMembership(db, communityId, actor.userId);
  assertAuthorized(actor, "membership.approve", { communityId, membership });
  return db
    .select({
      membership: memberships,
      user: users,
      household: households,
    })
    .from(memberships)
    .innerJoin(users, eq(users.id, memberships.userId))
    .leftJoin(households, eq(households.id, memberships.householdId))
    .where(
      and(
        eq(memberships.communityId, communityId),
        eq(memberships.status, "pending"),
        isNull(memberships.deletedAt),
      ),
    );
}

export async function decideMembership(
  db: AppDb,
  actor: Actor,
  input: { communityId: string; membershipId: string; decision: "approved" | "rejected" },
) {
  const actorMembership = await getMembership(db, input.communityId, actor.userId);
  assertAuthorized(actor, "membership.approve", {
    communityId: input.communityId,
    membership: actorMembership,
  });

  const row = await db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.id, input.membershipId),
        eq(memberships.communityId, input.communityId),
        isNull(memberships.deletedAt),
      ),
    )
    .get();

  if (!row) {
    throw Object.assign(new Error("Membership not found."), { status: 404 });
  }
  if (row.status !== "pending") {
    throw Object.assign(new Error("Only pending memberships can be decided."), {
      status: 400,
    });
  }
  if (!row.financialImplicationsAgreedAt) {
    throw Object.assign(
      new Error("The homeowner must agree to the financial implications first."),
      { status: 400 },
    );
  }

  const now = nowIso();
  await db
    .update(memberships)
    .set({
      status: input.decision,
      approvalSource: "admin",
      decidedBy: actor.userId,
      decidedAt: now,
    })
    .where(
      and(
        eq(memberships.id, row.id),
        eq(memberships.communityId, input.communityId),
      ),
    );

  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: input.decision === "approved" ? "membership.approve" : "membership.reject",
    resourceType: "membership",
    resourceId: row.id,
  });
}

export async function changeCommunityAdmin(
  db: AppDb,
  actor: Actor,
  input: { communityId: string; newAdminUserId: string; reason?: string },
) {
  assertAuthorized(actor, "admin.change", { communityId: input.communityId });

  const community = await db
    .select()
    .from(communities)
    .where(eq(communities.id, input.communityId))
    .get();
  if (!community) {
    throw Object.assign(new Error("Community not found."), { status: 404 });
  }

  let membership = await getMembership(db, input.communityId, input.newAdminUserId);
  const now = nowIso();
  if (!membership) {
    const membershipId = createId();
    await db.insert(memberships).values({
      id: membershipId,
      communityId: input.communityId,
      userId: input.newAdminUserId,
      role: "admin",
      status: "approved",
      approvalSource: "admin",
      decidedBy: actor.userId,
      decidedAt: now,
      createdAt: now,
    });
    membership = {
      id: membershipId,
      communityId: input.communityId,
      userId: input.newAdminUserId,
      householdId: null,
      role: "admin",
      status: "approved",
    };
  } else {
    await db
      .update(memberships)
      .set({
        role: "admin",
        status: "approved",
        approvalSource: "admin",
        decidedBy: actor.userId,
        decidedAt: now,
      })
      .where(eq(memberships.id, membership.id));
  }

  if (community.currentAdminMembershipId && community.currentAdminMembershipId !== membership.id) {
    await db
      .update(memberships)
      .set({ role: "homeowner" })
      .where(eq(memberships.id, community.currentAdminMembershipId));
  }

  await db
    .update(communities)
    .set({ currentAdminMembershipId: membership.id })
    .where(eq(communities.id, input.communityId));

  await db.insert(adminChangeEvents).values({
    id: createId(),
    communityId: input.communityId,
    previousAdminMembershipId: community.currentAdminMembershipId,
    newAdminMembershipId: membership.id,
    changedBy: actor.userId,
    reason: input.reason ?? null,
    createdAt: now,
  });

  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "admin.changed",
    resourceType: "community",
    resourceId: input.communityId,
  });
}

export async function raiseAdminConcern(
  db: AppDb,
  actor: Actor,
  input: { communityId: string; body: string },
) {
  const membership = await getMembership(db, input.communityId, actor.userId);
  assertAuthorized(actor, "concern.raise", {
    communityId: input.communityId,
    membership,
  });
  if (!membership) {
    throw Object.assign(new Error("Join the community before raising a concern."), {
      status: 403,
    });
  }
  const id = createId();
  await db.insert(adminConcerns).values({
    id,
    communityId: input.communityId,
    raisedByMembershipId: membership.id,
    body: input.body,
    status: "open",
    createdAt: nowIso(),
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "admin.concern_raised",
    resourceType: "admin_concern",
    resourceId: id,
  });
  return id;
}

export async function importResidentRecords(
  db: AppDb,
  actor: Actor,
  input: {
    communityId: string;
    sourceNote: string;
    rows: Array<{ name: string; address: string; email?: string }>;
  },
) {
  assertAuthorized(actor, "resident.import", { communityId: input.communityId });
  const importId = createId();
  const now = nowIso();
  // R2 is deferred: keep a non-R2 key so the NOT NULL column is satisfied
  // without adding a FILES binding or any object-store code path.
  const deferredKey = `deferred/${input.communityId}/imports/${importId}.csv`;

  await db.insert(residentImports).values({
    id: importId,
    communityId: input.communityId,
    r2Key: deferredKey,
    rowCount: input.rows.length,
    sourceNote: input.sourceNote,
    consentStatus: "not_verified",
    importedBy: actor.userId,
    importedAt: now,
  });

  for (const row of input.rows) {
    await db.insert(residentRecords).values({
      id: createId(),
      communityId: input.communityId,
      importId,
      normalizedName: normalizeName(row.name),
      normalizedAddress: normalizeAddress(row.address),
      normalizedEmail: row.email ? normalizeEmail(row.email) : null,
      rawR2Key: deferredKey,
      createdAt: now,
    });
  }

  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "resident.import",
    resourceType: "resident_import",
    resourceId: importId,
    metadata: { row_count: input.rows.length, r2: "deferred" },
  });

  return importId;
}
