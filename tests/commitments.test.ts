import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  commitments,
  households,
  memberships,
  tierSnapshots,
  users,
} from "../app/db/schema";
import {
  cancelCommitment,
  createCommitment,
  createExistingContractCheck,
  lockCommitment,
  readOfferTierState,
  withdrawCommitment,
} from "../app/lib/commitments.server";
import { openTestDb } from "./helpers/db";
import type { AppDb } from "../app/db/types";

const COMMUNITY_A = "01SYNC0MMVNTY0000000000001";
const OFFER = "01SYN0FFERLAWN000000000001";
const TIER_NEXT = "01SYNT1ERNEXT0000000000002";
const TIER_BASE = "01SYNT1ERBASE0000000000001";

function actor(
  overrides: Partial<{
    userId: string;
    email: string;
    name: string;
    platformRole: "none" | "platform_team";
  }> = {},
) {
  return {
    userId: overrides.userId ?? "01SYN0WNERAAAA000000000001",
    email: overrides.email ?? "avery.homeowner@example.com",
    name: overrides.name ?? "Avery Homeowner",
    platformRole: overrides.platformRole ?? ("none" as const),
    disabledAt: null,
  };
}

const avery = actor();
const blake = actor({
  userId: "01SYN0WNERBBBB000000000002",
  email: "blake.homeowner@example.com",
  name: "Blake Homeowner",
});
const admin = actor({
  userId: "01SYNADM1N0000000000000001",
  email: "alex.admin@example.com",
  name: "Alex Admin",
});
const vendor = actor({
  userId: "01SYNVEND0R000000000000001",
  email: "casey.vendor@example.com",
  name: "Casey Vendor",
});

async function addHousehold(
  db: AppDb,
  input: { userId: string; householdId: string; membershipId: string; email: string },
) {
  await db.insert(users).values({
    id: input.userId,
    email: input.email,
    name: "Synthetic Neighbor",
    platformRole: "none",
    createdAt: "2027-01-02T00:00:00.000Z",
    emailVerified: true,
    updatedAt: "2027-01-02T00:00:00.000Z",
  });
  await db.insert(households).values({
    id: input.householdId,
    communityId: COMMUNITY_A,
    normalizedAddress: `${input.householdId} example street`,
    createdAt: "2027-01-02T00:00:00.000Z",
  });
  await db.insert(memberships).values({
    id: input.membershipId,
    communityId: COMMUNITY_A,
    userId: input.userId,
    householdId: input.householdId,
    role: "homeowner",
    status: "approved",
    approvalSource: "admin",
    financialImplicationsAgreedAt: "2027-01-02T00:00:00.000Z",
    financialImplicationsVersion: "v1",
    createdAt: "2027-01-02T00:00:00.000Z",
  });
}

async function questionnaireCheck(
  db: AppDb,
  who: ReturnType<typeof actor>,
) {
  return createExistingContractCheck(db, who, {
    communityId: COMMUNITY_A,
    offerId: OFFER,
    method: "questionnaire",
    hasExistingContract: false,
  });
}

describe("commitments and recounts", () => {
  it("does not count a soft commitment until it is locked", async () => {
    const db = openTestDb(true);
    const before = await readOfferTierState(db, OFFER);
    expect(before.lockedHouseholdCount).toBe(1);
    expect(before.tier.id).toBe(TIER_BASE);

    await addHousehold(db, {
      userId: "01TEST0WNERCCC000000000003",
      householdId: "01TESTH0VSEH01D00000000003",
      membershipId: "01TESTMEMB0WNERC0000000003",
      email: "casey.homeowner@example.com",
    });
    const casey = actor({
      userId: "01TEST0WNERCCC000000000003",
      email: "casey.homeowner@example.com",
      name: "Synthetic Neighbor",
    });
    const checkId = await questionnaireCheck(db, casey);
    const created = await createCommitment(db, casey, {
      communityId: COMMUNITY_A,
      offerId: OFFER,
      kind: "soft",
      existingContractCheckId: checkId,
      targetTierId: TIER_NEXT,
    });
    expect(created.state.lockedHouseholdCount).toBe(1);
    expect(created.state.tier.id).toBe(TIER_BASE);

    const locked = await lockCommitment(db, casey, {
      communityId: COMMUNITY_A,
      commitmentId: created.commitmentId,
    });
    expect(locked.lockedHouseholdCount).toBe(2);
    expect(locked.tier.id).toBe(TIER_NEXT);
  });

  it("counts a hard commitment immediately, including a future start date", async () => {
    const db = openTestDb(true);
    await addHousehold(db, {
      userId: "01TEST0WNERDDD000000000004",
      householdId: "01TESTH0VSEH01D00000000004",
      membershipId: "01TESTMEMB0WNERD0000000004",
      email: "drew.homeowner@example.com",
    });
    const drew = actor({
      userId: "01TEST0WNERDDD000000000004",
      email: "drew.homeowner@example.com",
      name: "Synthetic Neighbor",
    });
    const checkId = await questionnaireCheck(db, drew);
    const created = await createCommitment(db, drew, {
      communityId: COMMUNITY_A,
      offerId: OFFER,
      kind: "hard",
      existingContractCheckId: checkId,
      startDate: "2027-03-01",
    });
    expect(created.state.lockedHouseholdCount).toBe(2);
    expect(created.state.tier.id).toBe(TIER_NEXT);
  });

  it("enforces one active commitment per household and writes a snapshot on each count change", async () => {
    const db = openTestDb(true);
    const snapshotsBefore = await db
      .select()
      .from(tierSnapshots)
      .where(eq(tierSnapshots.offerId, OFFER));

    await expect(
      createCommitment(db, blake, {
        communityId: COMMUNITY_A,
        offerId: OFFER,
        kind: "soft",
        existingContractCheckId: "01SYNCHECKBBBB000000000002",
        targetTierId: TIER_NEXT,
      }),
    ).rejects.toMatchObject({ status: 400 });

    const locked = await lockCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    expect(locked.lockedHouseholdCount).toBe(2);
    expect(locked.tier.id).toBe(TIER_NEXT);

    const snapshotsAfterLock = await db
      .select()
      .from(tierSnapshots)
      .where(eq(tierSnapshots.offerId, OFFER));
    expect(snapshotsAfterLock.length).toBe(snapshotsBefore.length + 1);
    expect(snapshotsAfterLock.some((row) => row.reason === "commitment_locked")).toBe(
      true,
    );

    const canceled = await cancelCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    expect(canceled.lockedHouseholdCount).toBe(1);
    expect(canceled.tier.id).toBe(TIER_BASE);

    const snapshotsAfterCancel = await db
      .select()
      .from(tierSnapshots)
      .where(eq(tierSnapshots.offerId, OFFER));
    expect(snapshotsAfterCancel.length).toBe(snapshotsAfterLock.length + 1);
    expect(
      snapshotsAfterCancel.some((row) => row.reason === "commitment_canceled"),
    ).toBe(true);
  });

  it("requires a new existing-contract check to re-commit after cancel", async () => {
    const db = openTestDb(true);
    await cancelCommitment(db, avery, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1THARD00000000001",
    });

    await expect(
      createCommitment(db, avery, {
        communityId: COMMUNITY_A,
        offerId: OFFER,
        kind: "hard",
        existingContractCheckId: "01SYNCHECKAAAA000000000001",
      }),
    ).rejects.toMatchObject({ status: 400 });

    await expect(
      createCommitment(db, avery, {
        communityId: COMMUNITY_A,
        offerId: OFFER,
        kind: "hard",
        existingContractCheckId: "missing-check",
      }),
    ).rejects.toMatchObject({ status: 400 });

    const checkId = await questionnaireCheck(db, avery);
    const recommit = await createCommitment(db, avery, {
      communityId: COMMUNITY_A,
      offerId: OFFER,
      kind: "hard",
      existingContractCheckId: checkId,
    });
    expect(recommit.commitmentId).not.toBe("01SYNC0MM1THARD00000000001");
    expect(recommit.state.lockedHouseholdCount).toBe(1);

    const rows = await db
      .select()
      .from(commitments)
      .where(
        and(
          eq(commitments.offerId, OFFER),
          eq(commitments.householdId, "01SYNH0VSEH01D000000000001"),
        ),
      );
    expect(rows.map((row) => row.status).sort()).toEqual(["canceled", "locked"]);
  });

  it("lets a household re-commit after withdrawing a soft commitment", async () => {
    const db = openTestDb(true);
    await withdrawCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    const checkId = await questionnaireCheck(db, blake);
    const created = await createCommitment(db, blake, {
      communityId: COMMUNITY_A,
      offerId: OFFER,
      kind: "soft",
      existingContractCheckId: checkId,
      targetTierId: TIER_NEXT,
    });
    expect(created.state.lockedHouseholdCount).toBe(1);
  });

  it("serializes two household locks so the final count and tier stay consistent", async () => {
    const db = openTestDb(true);
    await addHousehold(db, {
      userId: "01TEST0WNEREEE000000000005",
      householdId: "01TESTH0VSEH01D00000000005",
      membershipId: "01TESTMEMB0WNERE0000000005",
      email: "erin.homeowner@example.com",
    });
    await addHousehold(db, {
      userId: "01TEST0WNERFFF000000000006",
      householdId: "01TESTH0VSEH01D00000000006",
      membershipId: "01TESTMEMB0WNERF0000000006",
      email: "finn.homeowner@example.com",
    });
    const erin = actor({
      userId: "01TEST0WNEREEE000000000005",
      email: "erin.homeowner@example.com",
      name: "Synthetic Neighbor",
    });
    const finn = actor({
      userId: "01TEST0WNERFFF000000000006",
      email: "finn.homeowner@example.com",
      name: "Synthetic Neighbor",
    });
    const erinCheck = await questionnaireCheck(db, erin);
    const finnCheck = await questionnaireCheck(db, finn);

    const [first, second] = await Promise.all([
      createCommitment(db, erin, {
        communityId: COMMUNITY_A,
        offerId: OFFER,
        kind: "hard",
        existingContractCheckId: erinCheck,
      }),
      createCommitment(db, finn, {
        communityId: COMMUNITY_A,
        offerId: OFFER,
        kind: "hard",
        existingContractCheckId: finnCheck,
      }),
    ]);
    expect(first.commitmentId).not.toBe(second.commitmentId);

    const state = await readOfferTierState(db, OFFER);
    expect(state.lockedHouseholdCount).toBe(3);
    expect(state.tier.id).toBe(TIER_NEXT);

    const snapshots = await db
      .select()
      .from(tierSnapshots)
      .where(eq(tierSnapshots.offerId, OFFER));
    const counts = snapshots
      .map((row) => row.lockedHouseholdCount)
      .sort((a, b) => a - b);
    expect(counts.at(-1)).toBe(3);
  });

  it("returns 403 or 404 for actors who cannot commit", async () => {
    const db = openTestDb(true);
    await expect(
      createExistingContractCheck(db, admin, {
        communityId: COMMUNITY_A,
        offerId: OFFER,
        method: "questionnaire",
        hasExistingContract: false,
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      createExistingContractCheck(db, vendor, {
        communityId: COMMUNITY_A,
        offerId: OFFER,
        method: "questionnaire",
        hasExistingContract: false,
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      lockCommitment(db, avery, {
        communityId: COMMUNITY_A,
        commitmentId: "01SYNC0MM1TS0FT00000000002",
      }),
    ).rejects.toMatchObject({ status: 404 });
  });
});
