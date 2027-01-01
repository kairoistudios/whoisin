import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  auditLogs,
  contractTemplates,
  contracts,
  households,
  memberships,
  signatureRecords,
  users,
} from "../app/db/schema";
import {
  cancelCommitment,
  createCommitment,
  createExistingContractCheck,
  lockCommitment,
  readOfferTierState,
} from "../app/lib/commitments.server";
import { CONSENT_TEXT_VERSION } from "../app/lib/contracts";
import {
  downloadContractDocument,
  ensureContractForLockedCommitment,
  getContractForActor,
  signContract,
} from "../app/lib/contracts.server";
import { sha256Hex } from "../app/lib/hash";
import { openTestDb } from "./helpers/db";
import type { AppDb } from "../app/db/types";

const COMMUNITY_A = "01SYNC0MMVNTY0000000000001";
const OFFER = "01SYN0FFERLAWN000000000001";
const TIER_NEXT = "01SYNT1ERNEXT0000000000002";
const TIER_BASE = "01SYNT1ERBASE0000000000001";
const SEEDED_CONTRACT = "01SYNC0NTRACT0000000000001";
const SEEDED_SIGNATURE = "01SYNS1GNATVRE000000000001";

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
const otherVendor = actor({
  userId: "01SYNVEND0R000000000000002",
  email: "riley.vendor@example.com",
  name: "Riley Vendor",
});
const platform = actor({
  userId: "01SYNP1ATF0RM0000000000001",
  email: "pat.platform@example.test",
  name: "Pat Platform",
  platformRole: "platform_team",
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

async function questionnaireCheck(db: AppDb, who: ReturnType<typeof actor>) {
  return createExistingContractCheck(db, who, {
    communityId: COMMUNITY_A,
    offerId: OFFER,
    method: "questionnaire",
    hasExistingContract: false,
  });
}

async function signAs(
  db: AppDb,
  who: ReturnType<typeof actor>,
  contractId: string,
  sha256: string,
) {
  return signContract(db, who, {
    communityId: COMMUNITY_A,
    contractId,
    consent: true,
    consentTextVersion: CONSENT_TEXT_VERSION,
    contractSha256: sha256,
    ip: "203.0.113.20",
    userAgent: "ContractsTest/1.0",
  });
}

describe("contracts and signing", () => {
  it("keeps the seeded signed-content hash equal to the stored contract body", async () => {
    const db = openTestDb(true);
    const row = await db
      .select()
      .from(contracts)
      .where(eq(contracts.id, SEEDED_CONTRACT))
      .get();
    expect(row?.renderedBody).toBeTruthy();
    expect(await sha256Hex(row!.renderedBody!)).toBe(row!.sha256);

    const signature = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.id, SEEDED_SIGNATURE))
      .get();
    const recomputed = await sha256Hex(row!.renderedBody!);
    expect(recomputed).toBe(row!.sha256);
    expect(signature?.contractSha256).toBe(recomputed);
  });

  it("creates a contract after a hard commitment locks and does not recount on sign", async () => {
    const db = openTestDb(true);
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
      kind: "hard",
      existingContractCheckId: checkId,
    });
    expect(created.state.lockedHouseholdCount).toBe(2);
    expect(created.state.tier.id).toBe(TIER_NEXT);

    const contract = await db
      .select()
      .from(contracts)
      .where(eq(contracts.commitmentId, created.commitmentId))
      .get();
    expect(contract?.status).toBe("awaiting_signature");
    expect(contract?.templateVersion).toBe(1);
    expect(await sha256Hex(contract!.renderedBody!)).toBe(contract!.sha256);

    const signed = await signAs(db, casey, contract!.id, contract!.sha256);
    expect(signed.sha256).toBe(contract!.sha256);

    const after = await readOfferTierState(db, OFFER);
    expect(after.lockedHouseholdCount).toBe(2);
    expect(after.tier.id).toBe(TIER_NEXT);

    const signature = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.id, signed.signatureRecordId))
      .get();
    expect(signature?.contractSha256).toBe(contract!.sha256);
    expect(signature?.signerEmail).toBe("casey.homeowner@example.com");
    expect(signature?.provider).toBe("in_house");
    expect(signature?.signerRole).toBe("homeowner");
    expect(signature?.signerUserId).toBe(casey.userId);
    expect(signature?.consentTextVersion).toBe(CONSENT_TEXT_VERSION);

    const audit = await db
      .select()
      .from(auditLogs)
      .where(
        and(eq(auditLogs.action, "contract.sign"), eq(auditLogs.resourceId, contract!.id)),
      );
    expect(audit.length).toBe(1);
  });

  it("does not create a contract for an open soft commitment, then locks through the step 4 path", async () => {
    const db = openTestDb(true);
    const before = await readOfferTierState(db, OFFER);
    expect(before.lockedHouseholdCount).toBe(1);
    expect(before.tier.id).toBe(TIER_BASE);

    await expect(
      ensureContractForLockedCommitment(db, {
        communityId: COMMUNITY_A,
        commitmentId: "01SYNC0MM1TS0FT00000000002",
      }),
    ).rejects.toMatchObject({ status: 400 });

    const locked = await lockCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    expect(locked.lockedHouseholdCount).toBe(2);
    expect(locked.tier.id).toBe(TIER_NEXT);

    const contract = await db
      .select()
      .from(contracts)
      .where(eq(contracts.commitmentId, "01SYNC0MM1TS0FT00000000002"))
      .get();
    expect(contract?.status).toBe("awaiting_signature");

    const view = await getContractForActor(db, blake, COMMUNITY_A, contract!.id);
    expect(view.canSign).toBe(true);
    expect(view.renderedBody).toContain("Blake Homeowner");
    expect(view.renderedBody).toContain("3500 USD");

    await signAs(db, blake, contract!.id, view.sha256);
    const afterSign = await readOfferTierState(db, OFFER);
    expect(afterSign.lockedHouseholdCount).toBe(2);
    expect(afterSign.tier.id).toBe(TIER_NEXT);
  });

  it("rejects a second signature and keeps the first signature record immutable", async () => {
    const db = openTestDb(true);
    const view = await getContractForActor(db, avery, COMMUNITY_A, SEEDED_CONTRACT);
    expect(view.status).toBe("signed");
    expect(view.canSign).toBe(false);

    await expect(signAs(db, avery, SEEDED_CONTRACT, view.sha256)).rejects.toMatchObject({
      status: 400,
    });

    const signatures = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.contractId, SEEDED_CONTRACT));
    expect(signatures).toHaveLength(1);

    await expect(
      db
        .update(signatureRecords)
        .set({ ip: "203.0.113.99" })
        .where(eq(signatureRecords.id, SEEDED_SIGNATURE)),
    ).rejects.toThrow(/immutable/i);
    await expect(
      db.delete(signatureRecords).where(eq(signatureRecords.id, SEEDED_SIGNATURE)),
    ).rejects.toThrow(/immutable/i);
  });

  it("keeps the contract on the template version frozen at creation", async () => {
    const db = openTestDb(true);
    await db.insert(contractTemplates).values({
      id: "01TESTTEMP1ATEV20000000002",
      categoryId: "01SYNCATEG0RY0000000000001",
      vendorId: "01SYNVEND0RBIZ000000000001",
      version: 2,
      bodyR2Key: "templates/synthetic-lawn-v2.txt",
      body: "PLACEHOLDER TEMPLATE TEXT V2. Pending legal review.",
      sha256: await sha256Hex("PLACEHOLDER TEMPLATE TEXT V2. Pending legal review."),
      legalReviewStatus: "not_reviewed",
    });

    const seeded = await db
      .select()
      .from(contracts)
      .where(eq(contracts.id, SEEDED_CONTRACT))
      .get();
    expect(seeded?.templateId).toBe("01SYNTEMP1ATE0000000000001");
    expect(seeded?.templateVersion).toBe(1);

    await lockCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    const blakeContract = await db
      .select()
      .from(contracts)
      .where(eq(contracts.commitmentId, "01SYNC0MM1TS0FT00000000002"))
      .get();
    expect(blakeContract?.templateId).toBe("01SYNTEMP1ATE0000000000001");
    expect(blakeContract?.templateVersion).toBe(1);
    expect(blakeContract?.renderedBody).toContain("version 1");
    expect(blakeContract?.renderedBody).not.toContain("TEMPLATE TEXT V2");
  });

  it("rejects a hash that does not match the viewed contract content", async () => {
    const db = openTestDb(true);
    await lockCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    const contract = await db
      .select()
      .from(contracts)
      .where(eq(contracts.commitmentId, "01SYNC0MM1TS0FT00000000002"))
      .get();
    await expect(
      signAs(
        db,
        blake,
        contract!.id,
        "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      ),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("returns 403 or 404 for actors who cannot read or sign", async () => {
    const db = openTestDb(true);
    await expect(
      getContractForActor(db, blake, COMMUNITY_A, SEEDED_CONTRACT),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      signContract(db, blake, {
        communityId: COMMUNITY_A,
        contractId: SEEDED_CONTRACT,
        consent: true,
        consentTextVersion: CONSENT_TEXT_VERSION,
        contractSha256: "2418adfc41ad57ea8dfd27fc468e0f77458629f7866e88db47ee51ff1c0591f1",
        ip: "203.0.113.20",
        userAgent: "ContractsTest/1.0",
      }),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      signContract(db, admin, {
        communityId: COMMUNITY_A,
        contractId: SEEDED_CONTRACT,
        consent: true,
        consentTextVersion: CONSENT_TEXT_VERSION,
        contractSha256: "2418adfc41ad57ea8dfd27fc468e0f77458629f7866e88db47ee51ff1c0591f1",
        ip: "203.0.113.20",
        userAgent: "ContractsTest/1.0",
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      signContract(db, vendor, {
        communityId: COMMUNITY_A,
        contractId: SEEDED_CONTRACT,
        consent: true,
        consentTextVersion: CONSENT_TEXT_VERSION,
        contractSha256: "2418adfc41ad57ea8dfd27fc468e0f77458629f7866e88db47ee51ff1c0591f1",
        ip: "203.0.113.20",
        userAgent: "ContractsTest/1.0",
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      getContractForActor(db, otherVendor, COMMUNITY_A, SEEDED_CONTRACT),
    ).rejects.toMatchObject({ status: 404 });

    const vendorView = await getContractForActor(
      db,
      vendor,
      COMMUNITY_A,
      SEEDED_CONTRACT,
    );
    expect(vendorView.id).toBe(SEEDED_CONTRACT);
    expect(vendorView.canSign).toBe(false);

    const adminView = await getContractForActor(db, admin, COMMUNITY_A, SEEDED_CONTRACT);
    expect(adminView.id).toBe(SEEDED_CONTRACT);
    expect(adminView.canSign).toBe(false);

    const platformView = await getContractForActor(
      db,
      platform,
      COMMUNITY_A,
      SEEDED_CONTRACT,
    );
    expect(platformView.id).toBe(SEEDED_CONTRACT);
    expect(platformView.canSign).toBe(false);
  });

  it("lets only the owning homeowner sign and writes nothing for other roles", async () => {
    const db = openTestDb(true);
    await lockCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    const contract = await db
      .select()
      .from(contracts)
      .where(eq(contracts.commitmentId, "01SYNC0MM1TS0FT00000000002"))
      .get();
    expect(contract?.status).toBe("awaiting_signature");

    const blakeView = await getContractForActor(db, blake, COMMUNITY_A, contract!.id);
    expect(blakeView.canSign).toBe(true);

    const denied = [
      { who: platform, status: 403 },
      { who: admin, status: 403 },
      { who: vendor, status: 403 },
      { who: avery, status: 404 },
    ] as const;

    for (const attempt of denied) {
      if (attempt.who !== avery) {
        const view = await getContractForActor(
          db,
          attempt.who,
          COMMUNITY_A,
          contract!.id,
        );
        expect(view.canSign).toBe(false);
      } else {
        await expect(
          getContractForActor(db, attempt.who, COMMUNITY_A, contract!.id),
        ).rejects.toMatchObject({ status: 404 });
      }
      await expect(
        signAs(db, attempt.who, contract!.id, contract!.sha256),
      ).rejects.toMatchObject({ status: attempt.status });
    }

    const signaturesBefore = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.contractId, contract!.id));
    expect(signaturesBefore).toHaveLength(0);
    const auditsBefore = await db
      .select()
      .from(auditLogs)
      .where(
        and(eq(auditLogs.action, "contract.sign"), eq(auditLogs.resourceId, contract!.id)),
      );
    expect(auditsBefore).toHaveLength(0);

    const signed = await signAs(db, blake, contract!.id, contract!.sha256);
    const signature = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.id, signed.signatureRecordId))
      .get();
    expect(signature?.signerRole).toBe("homeowner");
    expect(signature?.signerUserId).toBe(blake.userId);
    expect(signature?.signerEmail).toBe("blake.homeowner@example.com");

    const after = await getContractForActor(db, blake, COMMUNITY_A, contract!.id);
    expect(after.canSign).toBe(false);
    expect(after.status).toBe("signed");
  });

  it("hides the sign form after cancel and keeps can-sign aligned with the action", async () => {
    const db = openTestDb(true);
    await lockCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });
    const contract = await db
      .select()
      .from(contracts)
      .where(eq(contracts.commitmentId, "01SYNC0MM1TS0FT00000000002"))
      .get();
    const beforeCancel = await getContractForActor(
      db,
      blake,
      COMMUNITY_A,
      contract!.id,
    );
    expect(beforeCancel.canSign).toBe(true);

    await cancelCommitment(db, blake, {
      communityId: COMMUNITY_A,
      commitmentId: "01SYNC0MM1TS0FT00000000002",
    });

    const afterCancel = await getContractForActor(db, blake, COMMUNITY_A, contract!.id);
    expect(afterCancel.canSign).toBe(false);
    expect(afterCancel.status).toBe("awaiting_signature");

    await expect(
      signAs(db, blake, contract!.id, contract!.sha256),
    ).rejects.toMatchObject({ status: 400 });

    const signatures = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.contractId, contract!.id));
    expect(signatures).toHaveLength(0);
    const audits = await db
      .select()
      .from(auditLogs)
      .where(
        and(eq(auditLogs.action, "contract.sign"), eq(auditLogs.resourceId, contract!.id)),
      );
    expect(audits).toHaveLength(0);
  });

  it("audits an authorized document download", async () => {
    const db = openTestDb(true);
    const downloaded = await downloadContractDocument(
      db,
      avery,
      COMMUNITY_A,
      SEEDED_CONTRACT,
      "203.0.113.20",
    );
    expect(await sha256Hex(downloaded.renderedBody)).toBe(downloaded.sha256);
    const audit = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.action, "file.download"),
          eq(auditLogs.resourceId, SEEDED_CONTRACT),
        ),
      );
    expect(audit.length).toBe(1);
  });
});
