import { and, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import {
  auditLogs,
  contractTemplates,
  contracts,
  existingContractChecks,
  sessions,
  signatureRecords,
  vendorCommunityApprovals,
} from "../app/db/schema";
import { createAuth } from "../app/lib/auth.server";
import { authorize } from "../app/lib/authz";
import {
  createExistingContractCheck,
  lockCommitment,
} from "../app/lib/commitments.server";
import { CONSENT_TEXT_VERSION } from "../app/lib/contracts";
import {
  getContractForActor,
  signContract,
} from "../app/lib/contracts.server";
import { sha256Hex } from "../app/lib/hash";
import { requestMagicLink } from "../app/lib/magic-link.server";
import { createMemoryMailer } from "../app/lib/mailer";
import {
  createContractTemplate,
  createDraftOffer,
  getOfferForActor,
  listOffersForVendor,
} from "../app/lib/offers.server";
import {
  consumeMagicLinkRateLimit,
  MAGIC_LINK_EMAIL_LIMIT,
  RateLimitError,
} from "../app/lib/rate-limit.server";
import {
  EXISTING_CONTRACT_MAX_BYTES,
  validateExistingContractUpload,
} from "../app/lib/uploads.server";
import { openTestDb } from "./helpers/db";
import { applyMigrations, applySeed, openMemoryDb } from "./helpers/sqlite";
import type { AppDb } from "../app/db/types";

const COMMUNITY_A = "01SYNC0MMVNTY0000000000001";
const OFFER = "01SYN0FFERLAWN000000000001";
const VENDOR_A = "01SYNVEND0RBIZ000000000001";
const SEEDED_CONTRACT = "01SYNC0NTRACT0000000000001";

const AUTH_ENV = {
  ENVIRONMENT: "local",
  BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-12",
  BETTER_AUTH_URL: "http://localhost:5173",
};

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

const blake = actor({
  userId: "01SYN0WNERBBBB000000000002",
  email: "blake.homeowner@example.com",
  name: "Blake Homeowner",
});
const vendor = actor({
  userId: "01SYNVEND0R000000000000001",
  email: "casey.vendor@example.com",
  name: "Casey Vendor",
});
const platform = actor({
  userId: "01SYNP1ATF0RM0000000000001",
  email: "pat.platform@example.test",
  name: "Pat Platform",
  platformRole: "platform_team",
});
const admin = actor({
  userId: "01SYNADM1N0000000000000001",
  email: "alex.admin@example.com",
  name: "Alex Admin",
});

async function unsignedBlakeContract(db: AppDb) {
  await lockCommitment(db, blake, {
    communityId: COMMUNITY_A,
    commitmentId: "01SYNC0MM1TS0FT00000000002",
  });
  const contract = await db
    .select()
    .from(contracts)
    .where(eq(contracts.commitmentId, "01SYNC0MM1TS0FT00000000002"))
    .get();
  if (!contract) {
    throw new Error("expected Blake contract");
  }
  return contract;
}

describe("security findings WI-01 to WI-07", () => {
  it("WI-01: concurrent double sign leaves one signature row and no partial state", async () => {
    const db = openTestDb(true);
    const contract = await unsignedBlakeContract(db);
    const results = await Promise.allSettled([
      signContract(db, blake, {
        communityId: COMMUNITY_A,
        contractId: contract.id,
        consent: true,
        consentTextVersion: CONSENT_TEXT_VERSION,
        contractSha256: contract.sha256,
        ip: "203.0.113.20",
        userAgent: "SecurityTest/1.0",
      }),
      signContract(db, blake, {
        communityId: COMMUNITY_A,
        contractId: contract.id,
        consent: true,
        consentTextVersion: CONSENT_TEXT_VERSION,
        contractSha256: contract.sha256,
        ip: "203.0.113.21",
        userAgent: "SecurityTest/1.0",
      }),
    ]);

    const fulfilled = results.filter((row) => row.status === "fulfilled");
    const rejected = results.filter((row) => row.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      status: 400,
    });

    const signatures = await db
      .select()
      .from(signatureRecords)
      .where(eq(signatureRecords.contractId, contract.id));
    expect(signatures).toHaveLength(1);

    const signed = await db
      .select()
      .from(contracts)
      .where(eq(contracts.id, contract.id))
      .get();
    expect(signed?.status).toBe("signed");

    const audits = await db
      .select()
      .from(auditLogs)
      .where(
        and(eq(auditLogs.action, "contract.sign"), eq(auditLogs.resourceId, contract.id)),
      );
    expect(audits).toHaveLength(1);
  });

  it("WI-02: an unapproved vendor cannot list or read community offers", async () => {
    const db = openTestDb(true);
    const draftId = await createDraftOffer(db, admin, {
      communityId: COMMUNITY_A,
      categoryId: "01SYNCATEG0RY0000000000001",
      vendorId: VENDOR_A,
      title: "Pending vendor draft",
      description: "Draft used to prove vendor approval is required.",
      commitmentModes: "soft",
      feeConfig: {
        scenarios: [
          {
            scenario: "pilot_offplatform",
            payer: "homeowner",
            type: "flat",
            amount: 0,
          },
        ],
      },
      contractTemplateId: "01SYNTEMP1ATE0000000000001",
    });

    await db
      .update(vendorCommunityApprovals)
      .set({ status: "pending" })
      .where(
        and(
          eq(vendorCommunityApprovals.communityId, COMMUNITY_A),
          eq(vendorCommunityApprovals.vendorId, VENDOR_A),
        ),
      );

    expect(
      authorize(vendor, "offer.read", {
        communityId: COMMUNITY_A,
        vendorUser: true,
        vendorCommunityApproved: false,
      }),
    ).toBe(false);

    const listed = await listOffersForVendor(db, vendor, VENDOR_A);
    expect(listed).toEqual([]);
    await expect(
      getOfferForActor(db, vendor, COMMUNITY_A, OFFER),
    ).rejects.toMatchObject({ status: 404 });
    await expect(
      getOfferForActor(db, vendor, COMMUNITY_A, draftId),
    ).rejects.toMatchObject({ status: 404 });

    const approvedList = await listOffersForVendor(db, platform, VENDOR_A);
    expect(approvedList.some((row) => row.id === OFFER)).toBe(true);
  });

  it("WI-03: signed contract content updates abort and reseed leaves signed rows unchanged", () => {
    const sqlite = openMemoryDb();
    applyMigrations(sqlite);
    applySeed(sqlite);
    const before = sqlite
      .prepare("SELECT rendered_body, sha256, status FROM contracts WHERE id = ?")
      .get(SEEDED_CONTRACT) as {
      rendered_body: string;
      sha256: string;
      status: string;
    };
    expect(before.status).toBe("signed");

    expect(() =>
      sqlite
        .prepare("UPDATE contracts SET rendered_body = ? WHERE id = ?")
        .run(`${before.rendered_body}\nmutated`, SEEDED_CONTRACT),
    ).toThrow(/immutable/i);
    expect(() =>
      sqlite
        .prepare("UPDATE contracts SET sha256 = ? WHERE id = ?")
        .run(
          "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
          SEEDED_CONTRACT,
        ),
    ).toThrow(/immutable/i);

    expect(() => applySeed(sqlite)).not.toThrow();
    const after = sqlite
      .prepare("SELECT rendered_body, sha256, status FROM contracts WHERE id = ?")
      .get(SEEDED_CONTRACT) as {
      rendered_body: string;
      sha256: string;
      status: string;
    };
    expect(after.rendered_body).toBe(before.rendered_body);
    expect(after.sha256).toBe(before.sha256);
    expect(after.status).toBe("signed");
    sqlite.close();
  });

  it("WI-03: a hash mismatch on read is refused", async () => {
    const db = openTestDb(true);
    const contract = await unsignedBlakeContract(db);
    await db
      .update(contracts)
      .set({ renderedBody: `${contract.renderedBody}\nmutated` })
      .where(eq(contracts.id, contract.id));

    await expect(
      getContractForActor(db, blake, COMMUNITY_A, contract.id),
    ).rejects.toMatchObject({ status: 400 });
    await expect(
      signContract(db, blake, {
        communityId: COMMUNITY_A,
        contractId: contract.id,
        consent: true,
        consentTextVersion: CONSENT_TEXT_VERSION,
        contractSha256: contract.sha256,
        ip: "203.0.113.20",
        userAgent: "SecurityTest/1.0",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("WI-04: parallel magic-link requests cannot exceed the email cap", async () => {
    const db = openTestDb();
    for (let i = 0; i < MAGIC_LINK_EMAIL_LIMIT - 1; i += 1) {
      await consumeMagicLinkRateLimit(db, {
        email: "rate.limit@example.com",
        ip: `203.0.113.${i + 1}`,
      });
    }

    const pair = await Promise.allSettled([
      consumeMagicLinkRateLimit(db, {
        email: "rate.limit@example.com",
        ip: "203.0.113.50",
      }),
      consumeMagicLinkRateLimit(db, {
        email: "rate.limit@example.com",
        ip: "203.0.113.51",
      }),
    ]);
    const allowed = pair.filter((row) => row.status === "fulfilled");
    const denied = pair.filter((row) => row.status === "rejected");
    expect(allowed).toHaveLength(1);
    expect(denied).toHaveLength(1);
    expect((denied[0] as PromiseRejectedResult).reason).toBeInstanceOf(RateLimitError);

    await expect(
      consumeMagicLinkRateLimit(db, {
        email: "rate.limit@example.com",
        ip: "203.0.113.52",
      }),
    ).rejects.toBeInstanceOf(RateLimitError);
  });

  it("WI-05: session tokens are stored hashed and a stolen row cannot authenticate", async () => {
    const db = openTestDb(true);
    const mailer = createMemoryMailer();
    const auth = createAuth({ db, env: AUTH_ENV, mailer });
    await requestMagicLink({
      auth,
      db,
      env: { ENVIRONMENT: "local", EMAIL_ENFORCE_ALLOWLIST: "false" },
      request: new Request("http://localhost:5173/sign-in", {
        headers: { origin: "http://localhost:5173" },
      }),
      email: "avery.homeowner@example.com",
      callbackURL: "/",
      ip: "203.0.113.10",
    });
    const urlMatch = mailer.messages[0]?.text.match(/https?:\/\/\S+/);
    const verifyResponse = await auth.handler(
      new Request(urlMatch![0]!, {
        headers: { origin: "http://localhost:5173" },
      }),
    );
    const cookie = verifyResponse.headers.get("set-cookie");
    expect(cookie).toBeTruthy();
    const cookiePair = cookie!.split(";")[0]!;
    const cookieToken = decodeURIComponent(cookiePair.split("=")[1] ?? "").split(".")[0];

    const stored = await db.select().from(sessions);
    expect(stored).toHaveLength(1);
    expect(stored[0]?.token).toMatch(/^[a-f0-9]{64}$/);
    expect(stored[0]?.token).not.toBe(cookieToken);

    const live = await auth.api.getSession({
      headers: new Headers({ cookie: cookiePair }),
    });
    expect(live?.user.email).toBe("avery.homeowner@example.com");

    const stolen = await auth.api.getSession({
      headers: new Headers({
        cookie: `better-auth.session_token=${stored[0]!.token}`,
      }),
    });
    expect(stolen).toBeNull();
  });

  it("WI-06: client-supplied upload keys are ignored and the validator rejects non-PDF or oversized files", async () => {
    const db = openTestDb(true);
    const checkId = await createExistingContractCheck(db, blake, {
      communityId: COMMUNITY_A,
      offerId: OFFER,
      method: "upload",
      hasExistingContract: true,
      uploadR2Key: "other-community/stolen.pdf",
      uploadSha256: "bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb",
    });
    const row = await db
      .select()
      .from(existingContractChecks)
      .where(eq(existingContractChecks.id, checkId))
      .get();
    expect(row?.uploadR2Key).toBe(
      `${COMMUNITY_A}/existing-contracts/${checkId}.pdf`,
    );
    expect(row?.uploadR2Key).not.toBe("other-community/stolen.pdf");

    const pdf = new TextEncoder().encode("%PDF-1.4 synthetic");
    expect(
      validateExistingContractUpload({
        contentType: "application/pdf",
        bytes: pdf,
      }).ok,
    ).toBe(true);
    expect(
      validateExistingContractUpload({
        contentType: "image/png",
        bytes: pdf,
      }).ok,
    ).toBe(false);
    expect(
      validateExistingContractUpload({
        contentType: "application/pdf",
        bytes: new TextEncoder().encode("not-a-pdf"),
      }).ok,
    ).toBe(false);
    expect(
      validateExistingContractUpload({
        contentType: "application/pdf",
        bytes: pdf,
        size: EXISTING_CONTRACT_MAX_BYTES + 1,
      }).ok,
    ).toBe(false);
  });

  it("WI-07: template hashes are computed on the server from the stored body", async () => {
    const db = openTestDb(true);
    const body = "PLACEHOLDER TEMPLATE TEXT. Server hash only.";
    const id = await createContractTemplate(db, platform, {
      categoryId: "01SYNCATEG0RY0000000000001",
      vendorId: VENDOR_A,
      version: 9,
      bodyR2Key: "templates/server-hash-v9.txt",
      body,
      sha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    });
    const row = await db
      .select()
      .from(contractTemplates)
      .where(eq(contractTemplates.id, id))
      .get();
    expect(row?.body).toBe(body);
    expect(row?.sha256).toBe(await sha256Hex(body));
    expect(row?.sha256).not.toBe(
      "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
    );

    await expect(
      createContractTemplate(db, platform, {
        version: 10,
        bodyR2Key: "templates/empty.txt",
        body: "   ",
        sha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });
});
