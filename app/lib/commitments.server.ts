import { and, eq, isNull } from "drizzle-orm";
import {
  commitments,
  existingContractChecks,
  offers,
  tierSnapshots,
  tiers,
} from "~/db/schema";
import type { AppDb } from "~/db/types";
import { writeAuditLog } from "./audit.server";
import { runAtomicStatements, type SqlStatement } from "./atomic.server";
import { assertAuthorized, notFound, type Actor } from "./authz";
import {
  countsTowardTier,
  initialStatusForKind,
  isActiveCommitmentStatus,
  offerAllowsKind,
  type CommitmentKind,
  type ExistingContractMethod,
  type TierSnapshotReason,
} from "./commitments";
import { getMembership, requireCommunityAccess } from "./guards.server";
import { createId, nowIso } from "./ids";
import { existingContractStorageKey } from "./uploads.server";
import { isVendorApprovedForCommunity, isVendorUser } from "./vendors.server";
import { tierForLockedCount } from "./tier-engine";
import {
  ensureContractForLockedCommitment,
  getContractIdForCommitment,
} from "./contracts.server";

export type ExistingContractCheckInput = {
  communityId: string;
  offerId: string;
  method: ExistingContractMethod;
  hasExistingContract: boolean;
  existingContractEndDate?: string | null;
  answers?: Record<string, unknown>;
  uploadR2Key?: string | null;
  uploadSha256?: string | null;
};

export type CreateCommitmentInput = {
  communityId: string;
  offerId: string;
  kind: CommitmentKind;
  existingContractCheckId: string;
  targetTierId?: string | null;
  startDate?: string | null;
};

export type OfferTierState = {
  offerId: string;
  lockedHouseholdCount: number;
  tier: {
    id: string;
    position: number;
    minHouseholds: number;
    maxHouseholds: number | null;
    priceCents: number;
    currency: string;
    priceUnit: string;
    serviceLevel: string;
  };
  latestSnapshotId: string | null;
};

function badRequest(message: string): never {
  throw new Response(message, { status: 400 });
}

function isUniqueConstraint(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /UNIQUE/i.test(message);
}

async function loadOffer(db: AppDb, offerId: string) {
  return (
    (await db
      .select()
      .from(offers)
      .where(and(eq(offers.id, offerId), isNull(offers.deletedAt)))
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

async function countLockedHouseholds(db: AppDb, offerId: string): Promise<number> {
  const rows = await db
    .select()
    .from(commitments)
    .where(
      and(
        eq(commitments.offerId, offerId),
        eq(commitments.status, "locked"),
        isNull(commitments.deletedAt),
      ),
    );
  return rows.length;
}

async function latestSnapshot(db: AppDb, offerId: string) {
  const rows = await db
    .select()
    .from(tierSnapshots)
    .where(and(eq(tierSnapshots.offerId, offerId), isNull(tierSnapshots.deletedAt)));
  if (rows.length === 0) {
    return null;
  }
  return rows.sort((a, b) => {
    if (a.effectiveFrom !== b.effectiveFrom) {
      return a.effectiveFrom < b.effectiveFrom ? 1 : -1;
    }
    if (a.createdAt !== b.createdAt) {
      return a.createdAt < b.createdAt ? 1 : -1;
    }
    return a.id < b.id ? 1 : -1;
  })[0]!;
}

function snapshotInsertStatement(input: {
  snapshotId: string;
  communityId: string;
  offerId: string;
  reason: TierSnapshotReason;
  causedByCommitmentId: string | null;
  now: string;
}): SqlStatement {
  return {
    sql: `INSERT INTO tier_snapshots (
      id, community_id, offer_id, tier_id, locked_household_count, reason,
      caused_by_commitment_id, effective_from, created_at
    )
    SELECT ?, ?, ?, t.id, cnt.locked_count, ?, ?, ?, ?
    FROM (
      SELECT COUNT(*) AS locked_count
      FROM commitments
      WHERE offer_id = ? AND status = 'locked' AND deleted_at IS NULL
    ) AS cnt
    JOIN tiers t
      ON t.offer_id = ?
     AND t.deleted_at IS NULL
     AND t.min_households <= cnt.locked_count
     AND (t.max_households IS NULL OR t.max_households >= cnt.locked_count)
    WHERE
      (
        SELECT COUNT(*) FROM tier_snapshots
        WHERE offer_id = ? AND deleted_at IS NULL
      ) = 0
      OR EXISTS (
        SELECT 1 FROM (
          SELECT locked_household_count, tier_id
          FROM tier_snapshots
          WHERE offer_id = ? AND deleted_at IS NULL
          ORDER BY effective_from DESC, created_at DESC, id DESC
          LIMIT 1
        ) AS latest
        WHERE latest.locked_household_count != cnt.locked_count
           OR latest.tier_id != t.id
      )`,
    params: [
      input.snapshotId,
      input.communityId,
      input.offerId,
      input.reason,
      input.causedByCommitmentId,
      input.now,
      input.now,
      input.offerId,
      input.offerId,
      input.offerId,
      input.offerId,
    ],
  };
}

async function recountAfterChange(
  db: AppDb,
  input: {
    communityId: string;
    offerId: string;
    reason: TierSnapshotReason;
    causedByCommitmentId: string | null;
    mutation: SqlStatement;
  },
): Promise<OfferTierState> {
  const now = nowIso();
  try {
    const results = await runAtomicStatements(db, [
      input.mutation,
      snapshotInsertStatement({
        snapshotId: createId(),
        communityId: input.communityId,
        offerId: input.offerId,
        reason: input.reason,
        causedByCommitmentId: input.causedByCommitmentId,
        now,
      }),
    ]);
    if ((results[0]?.changes ?? 0) < 1) {
      badRequest("The commitment could not be updated.");
    }
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    if (isUniqueConstraint(error)) {
      badRequest("This household already has an active commitment on the offer.");
    }
    throw error;
  }
  return readOfferTierState(db, input.offerId);
}

export async function readOfferTierState(
  db: AppDb,
  offerId: string,
): Promise<OfferTierState> {
  const schedule = await loadLiveTiers(db, offerId);
  if (schedule.length === 0) {
    badRequest("This offer has no tier schedule.");
  }
  const lockedHouseholdCount = await countLockedHouseholds(db, offerId);
  const tier = tierForLockedCount(schedule, lockedHouseholdCount);
  const snapshot = await latestSnapshot(db, offerId);
  return {
    offerId,
    lockedHouseholdCount,
    tier: {
      id: tier.id,
      position: tier.position,
      minHouseholds: tier.minHouseholds,
      maxHouseholds: tier.maxHouseholds,
      priceCents: tier.priceCents,
      currency: tier.currency,
      priceUnit: tier.priceUnit,
      serviceLevel: tier.serviceLevel,
    },
    latestSnapshotId: snapshot?.id ?? null,
  };
}

async function requireHouseholdActor(
  db: AppDb,
  actor: Actor,
  communityId: string,
  action:
    | "commitment.create"
    | "commitment.lock"
    | "commitment.cancel"
    | "commitment.withdraw"
    | "contract_check.create",
) {
  const membership = await requireCommunityAccess(db, actor, communityId, action);
  if (!membership || membership.status !== "approved" || !membership.householdId) {
    throw new Response("Forbidden", { status: 403 });
  }
  assertAuthorized(actor, action, { communityId, membership });
  return membership;
}

async function requireOpenOffer(
  db: AppDb,
  communityId: string,
  offerId: string,
) {
  const offer = await loadOffer(db, offerId);
  if (!offer || offer.communityId !== communityId) {
    notFound();
  }
  if (offer.status !== "open") {
    badRequest("Commitments are allowed only while the offer is open.");
  }
  return offer;
}

export async function createExistingContractCheck(
  db: AppDb,
  actor: Actor,
  input: ExistingContractCheckInput,
) {
  const membership = await requireHouseholdActor(
    db,
    actor,
    input.communityId,
    "contract_check.create",
  );
  await requireOpenOffer(db, input.communityId, input.offerId);

  if (input.method === "upload" && !input.uploadSha256) {
    badRequest("Upload checks need a SHA-256 digest.");
  }

  const id = createId();
  await db.insert(existingContractChecks).values({
    id,
    communityId: input.communityId,
    offerId: input.offerId,
    householdId: membership.householdId!,
    method: input.method,
    uploadR2Key:
      input.method === "upload"
        ? existingContractStorageKey(input.communityId, id)
        : null,
    uploadSha256:
      input.method === "upload" ? (input.uploadSha256?.toLowerCase() ?? null) : null,
    answers:
      input.answers ??
      ({
        has_existing_contract: input.hasExistingContract,
      } satisfies Record<string, unknown>),
    hasExistingContract: input.hasExistingContract,
    existingContractEndDate: input.existingContractEndDate || null,
    createdAt: nowIso(),
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "existing_contract_check.created",
    resourceType: "existing_contract_check",
    resourceId: id,
    metadata: { offer_id: input.offerId, method: input.method, r2: "deferred" },
  });
  return id;
}

async function requireUnusedCheck(
  db: AppDb,
  input: {
    checkId: string;
    communityId: string;
    offerId: string;
    householdId: string;
  },
) {
  const check = await db
    .select()
    .from(existingContractChecks)
    .where(
      and(
        eq(existingContractChecks.id, input.checkId),
        isNull(existingContractChecks.deletedAt),
      ),
    )
    .get();
  if (
    !check ||
    check.communityId !== input.communityId ||
    check.offerId !== input.offerId ||
    check.householdId !== input.householdId
  ) {
    badRequest("An existing-contract check is required before any commitment.");
  }
  const used = await db
    .select()
    .from(commitments)
    .where(eq(commitments.existingContractCheckId, check.id))
    .get();
  if (used) {
    badRequest("Each commitment needs its own existing-contract check.");
  }
  return check;
}

export async function createCommitment(
  db: AppDb,
  actor: Actor,
  input: CreateCommitmentInput,
) {
  const membership = await requireHouseholdActor(
    db,
    actor,
    input.communityId,
    "commitment.create",
  );
  const offer = await requireOpenOffer(db, input.communityId, input.offerId);
  if (!offerAllowsKind(offer.commitmentModes, input.kind)) {
    badRequest("This offer does not allow that commitment kind.");
  }

  const householdId = membership.householdId!;
  const active = await db
    .select()
    .from(commitments)
    .where(
      and(
        eq(commitments.offerId, offer.id),
        eq(commitments.householdId, householdId),
        isNull(commitments.deletedAt),
      ),
    );
  if (active.some((row) => isActiveCommitmentStatus(row.status))) {
    badRequest("This household already has an active commitment on the offer.");
  }

  await requireUnusedCheck(db, {
    checkId: input.existingContractCheckId,
    communityId: input.communityId,
    offerId: offer.id,
    householdId,
  });

  let targetTierId: string | null = null;
  if (input.kind === "soft") {
    if (!input.targetTierId) {
      badRequest("Soft commitments must target a tier.");
    }
    const schedule = await loadLiveTiers(db, offer.id);
    if (!schedule.some((tier) => tier.id === input.targetTierId)) {
      badRequest("Soft commitments must target a tier on this offer.");
    }
    targetTierId = input.targetTierId;
  } else if (input.targetTierId) {
    badRequest("Hard commitments do not target a tier.");
  }

  if (input.kind === "soft" && input.startDate) {
    badRequest("Only hard commitments may set a later start date.");
  }

  const now = nowIso();
  const id = createId();
  const status = initialStatusForKind(input.kind);
  const mutation: SqlStatement = {
    sql: `INSERT INTO commitments (
      id, community_id, offer_id, household_id, created_by_membership_id,
      kind, target_tier_id, status, start_date, existing_contract_check_id,
      locked_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    params: [
      id,
      input.communityId,
      offer.id,
      householdId,
      membership.id,
      input.kind,
      targetTierId,
      status,
      input.kind === "hard" ? input.startDate || null : null,
      input.existingContractCheckId,
      status === "locked" ? now : null,
      now,
      now,
    ],
  };

  const state = await recountAfterChange(db, {
    communityId: input.communityId,
    offerId: offer.id,
    reason: "commitment_locked",
    causedByCommitmentId: id,
    mutation,
  });

  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: input.kind === "hard" ? "commitment.locked" : "commitment.created",
    resourceType: "commitment",
    resourceId: id,
    metadata: { offer_id: offer.id, kind: input.kind, status },
  });

  if (status === "locked") {
    await ensureContractForLockedCommitment(db, {
      communityId: input.communityId,
      commitmentId: id,
    });
  }

  return { commitmentId: id, state };
}

async function loadOwnCommitment(
  db: AppDb,
  input: {
    communityId: string;
    commitmentId: string;
    householdId: string;
  },
) {
  const row = await db
    .select()
    .from(commitments)
    .where(and(eq(commitments.id, input.commitmentId), isNull(commitments.deletedAt)))
    .get();
  if (!row || row.communityId !== input.communityId) {
    notFound();
  }
  if (row.householdId !== input.householdId) {
    notFound();
  }
  return row;
}

export async function lockCommitment(
  db: AppDb,
  actor: Actor,
  input: { communityId: string; commitmentId: string },
) {
  const membership = await requireHouseholdActor(
    db,
    actor,
    input.communityId,
    "commitment.lock",
  );
  const row = await loadOwnCommitment(db, {
    communityId: input.communityId,
    commitmentId: input.commitmentId,
    householdId: membership.householdId!,
  });
  await requireOpenOffer(db, input.communityId, row.offerId);
  if (row.kind !== "soft" || row.status !== "open") {
    badRequest("Only an open soft commitment can be locked.");
  }

  const now = nowIso();
  const state = await recountAfterChange(db, {
    communityId: input.communityId,
    offerId: row.offerId,
    reason: "commitment_locked",
    causedByCommitmentId: row.id,
    mutation: {
      sql: `UPDATE commitments
            SET status = 'locked', locked_at = ?, updated_at = ?
            WHERE id = ? AND status = 'open' AND deleted_at IS NULL`,
      params: [now, now, row.id],
    },
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "commitment.locked",
    resourceType: "commitment",
    resourceId: row.id,
  });
  await ensureContractForLockedCommitment(db, {
    communityId: input.communityId,
    commitmentId: row.id,
  });
  return state;
}

export async function cancelCommitment(
  db: AppDb,
  actor: Actor,
  input: { communityId: string; commitmentId: string },
) {
  const membership = await requireHouseholdActor(
    db,
    actor,
    input.communityId,
    "commitment.cancel",
  );
  const row = await loadOwnCommitment(db, {
    communityId: input.communityId,
    commitmentId: input.commitmentId,
    householdId: membership.householdId!,
  });
  if (row.status !== "locked") {
    badRequest("Only a locked commitment can be canceled.");
  }

  const now = nowIso();
  const state = await recountAfterChange(db, {
    communityId: input.communityId,
    offerId: row.offerId,
    reason: "commitment_canceled",
    causedByCommitmentId: row.id,
    mutation: {
      sql: `UPDATE commitments
            SET status = 'canceled', updated_at = ?
            WHERE id = ? AND status = 'locked' AND deleted_at IS NULL`,
      params: [now, row.id],
    },
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "commitment.canceled",
    resourceType: "commitment",
    resourceId: row.id,
  });
  return state;
}

export async function withdrawCommitment(
  db: AppDb,
  actor: Actor,
  input: { communityId: string; commitmentId: string },
) {
  const membership = await requireHouseholdActor(
    db,
    actor,
    input.communityId,
    "commitment.withdraw",
  );
  const row = await loadOwnCommitment(db, {
    communityId: input.communityId,
    commitmentId: input.commitmentId,
    householdId: membership.householdId!,
  });
  if (row.status !== "open") {
    badRequest("Only an open soft commitment can be withdrawn.");
  }

  const now = nowIso();
  const state = await recountAfterChange(db, {
    communityId: input.communityId,
    offerId: row.offerId,
    reason: "manual",
    causedByCommitmentId: row.id,
    mutation: {
      sql: `UPDATE commitments
            SET status = 'withdrawn', updated_at = ?
            WHERE id = ? AND status = 'open' AND deleted_at IS NULL`,
      params: [now, row.id],
    },
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "commitment.withdrawn",
    resourceType: "commitment",
    resourceId: row.id,
  });
  return state;
}

export async function withdrawOpenCommitmentsForOffer(
  db: AppDb,
  input: {
    communityId: string;
    offerId: string;
    reason: TierSnapshotReason;
  },
) {
  const openRows = await db
    .select()
    .from(commitments)
    .where(
      and(
        eq(commitments.offerId, input.offerId),
        eq(commitments.status, "open"),
        isNull(commitments.deletedAt),
      ),
    );
  if (openRows.length === 0) {
    return readOfferTierState(db, input.offerId);
  }
  const now = nowIso();
  const statements: SqlStatement[] = openRows.map((row) => ({
    sql: `UPDATE commitments
          SET status = 'withdrawn', updated_at = ?
          WHERE id = ? AND status = 'open' AND deleted_at IS NULL`,
    params: [now, row.id],
  }));
  statements.push(
    snapshotInsertStatement({
      snapshotId: createId(),
      communityId: input.communityId,
      offerId: input.offerId,
      reason: input.reason,
      causedByCommitmentId: null,
      now,
    }),
  );
  await runAtomicStatements(db, statements);
  return readOfferTierState(db, input.offerId);
}

export async function getOfferCommitmentView(
  db: AppDb,
  actor: Actor,
  communityId: string,
  offerId: string,
) {
  const membership = await getMembership(db, communityId, actor.userId);
  const offer = await loadOffer(db, offerId);
  if (!offer || offer.communityId !== communityId) {
    notFound();
  }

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
    } else if (!membership) {
      notFound();
    } else if (membership.status !== "approved") {
      throw new Response(null, { status: 302, headers: { Location: "/pending" } });
    } else {
      assertAuthorized(actor, "commitment.read", { communityId, membership });
    }
  }

  const schedule = await loadLiveTiers(db, offer.id);
  const lockedHouseholdCount = await countLockedHouseholds(db, offer.id);
  const currentTier =
    schedule.length === 0
      ? null
      : tierForLockedCount(schedule, lockedHouseholdCount);
  const latest = await latestSnapshot(db, offer.id);
  const state: OfferTierState = {
    offerId: offer.id,
    lockedHouseholdCount,
    tier: currentTier
      ? {
          id: currentTier.id,
          position: currentTier.position,
          minHouseholds: currentTier.minHouseholds,
          maxHouseholds: currentTier.maxHouseholds,
          priceCents: currentTier.priceCents,
          currency: currentTier.currency,
          priceUnit: currentTier.priceUnit,
          serviceLevel: currentTier.serviceLevel,
        }
      : {
          id: "",
          position: 0,
          minHouseholds: 0,
          maxHouseholds: null,
          priceCents: 0,
          currency: "USD",
          priceUnit: "",
          serviceLevel: "",
        },
    latestSnapshotId: latest?.id ?? null,
  };
  const snapshots = await db
    .select()
    .from(tierSnapshots)
    .where(and(eq(tierSnapshots.offerId, offer.id), isNull(tierSnapshots.deletedAt)));
  snapshots.sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : 1));

  const householdId = membership?.householdId ?? null;
  const ownCommitments = householdId
    ? (
        await db
          .select()
          .from(commitments)
          .where(
            and(
              eq(commitments.offerId, offer.id),
              eq(commitments.householdId, householdId),
              isNull(commitments.deletedAt),
            ),
          )
      ).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1))
    : [];
  const activeCommitment =
    ownCommitments.find((row) => isActiveCommitmentStatus(row.status)) ?? null;

  const unusedChecks = householdId
    ? await unusedChecksForHousehold(db, offer.id, householdId)
    : [];

  const isAdmin =
    actor.platformRole === "platform_team" ||
    (membership?.role === "admin" && membership.status === "approved");
  const communityCommitments =
    isAdmin || vendorUser || actor.platformRole === "platform_team"
      ? await db
          .select()
          .from(commitments)
          .where(
            and(eq(commitments.offerId, offer.id), isNull(commitments.deletedAt)),
          )
      : [];

  return {
    state,
    snapshots: snapshots.map((row) => ({
      id: row.id,
      tierId: row.tierId,
      lockedHouseholdCount: row.lockedHouseholdCount,
      reason: row.reason,
      causedByCommitmentId: row.causedByCommitmentId,
      effectiveFrom: row.effectiveFrom,
    })),
    ownCommitments: ownCommitments.map((row) => ({
      id: row.id,
      kind: row.kind,
      status: row.status,
      targetTierId: row.targetTierId,
      startDate: row.startDate,
      lockedAt: row.lockedAt,
      existingContractCheckId: row.existingContractCheckId,
    })),
    activeCommitment: activeCommitment
      ? {
          id: activeCommitment.id,
          kind: activeCommitment.kind,
          status: activeCommitment.status,
          targetTierId: activeCommitment.targetTierId,
          startDate: activeCommitment.startDate,
          contractId: await getContractIdForCommitment(db, activeCommitment.id),
        }
      : null,
    unusedChecks: unusedChecks.map((row) => ({
      id: row.id,
      method: row.method,
      hasExistingContract: row.hasExistingContract,
      existingContractEndDate: row.existingContractEndDate,
    })),
    lockedCountVisible: true,
    communityLockedCount: communityCommitments.filter((row) =>
      countsTowardTier(row.status),
    ).length,
    canCommit: Boolean(
      membership?.status === "approved" &&
        membership.householdId &&
        offer.status === "open",
    ),
  };
}

async function unusedChecksForHousehold(
  db: AppDb,
  offerId: string,
  householdId: string,
) {
  const checks = await db
    .select()
    .from(existingContractChecks)
    .where(
      and(
        eq(existingContractChecks.offerId, offerId),
        eq(existingContractChecks.householdId, householdId),
        isNull(existingContractChecks.deletedAt),
      ),
    );
  const used = await db
    .select()
    .from(commitments)
    .where(eq(commitments.offerId, offerId));
  const usedIds = new Set(used.map((row) => row.existingContractCheckId));
  return checks.filter((row) => !usedIds.has(row.id));
}

export async function listSnapshotsForOffer(db: AppDb, offerId: string) {
  return db
    .select()
    .from(tierSnapshots)
    .where(and(eq(tierSnapshots.offerId, offerId), isNull(tierSnapshots.deletedAt)));
}
