import { describe, expect, it } from "vitest";
import { authorize } from "../app/lib/authz";
import { categories, tiers } from "../app/db/schema";
import {
  createCategory,
  createDraftOffer,
  getOfferForActor,
  listOffersForCommunity,
  saveTierSchedule,
  transitionOffer,
} from "../app/lib/offers.server";
import { and, eq, isNull } from "drizzle-orm";
import {
  claimVendorInvite,
  createVendorInvite,
  decideCommunityVendor,
  requireVendorAccess,
  reviewVendorApplication,
  submitVendorRequest,
} from "../app/lib/vendors.server";
import { openTestDb } from "./helpers/db";
import { users } from "../app/db/schema";

const COMMUNITY_A = "01SYNC0MMVNTY0000000000001";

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
const homeowner = actor();
const vendorA = actor({
  userId: "01SYNVEND0R000000000000001",
  email: "casey.vendor@example.com",
  name: "Casey Vendor",
});
const vendorB = actor({
  userId: "01SYNVEND0R000000000000002",
  email: "riley.vendor@example.com",
  name: "Riley Vendor",
});

describe("vendor applications and community approval", () => {
  it("approves a request only after platform review", async () => {
    const db = openTestDb(true);
    await db.insert(users).values({
      id: "01TESTVEND0RREQ00000000001",
      email: "new.vendor@example.com",
      name: "New Vendor",
      platformRole: "none",
      createdAt: "2027-01-02T00:00:00.000Z",
      emailVerified: true,
      updatedAt: "2027-01-02T00:00:00.000Z",
    });
    const applicant = actor({
      userId: "01TESTVEND0RREQ00000000001",
      email: "new.vendor@example.com",
      name: "New Vendor",
    });
    const created = await submitVendorRequest(db, applicant, {
      businessName: "Request Lawn Co",
      services: ["lawn"],
      serviceArea: "Example County",
      contactEmail: "new.vendor@example.com",
    });
    await expect(
      decideCommunityVendor(db, admin, {
        communityId: COMMUNITY_A,
        vendorId: created.vendorId,
        decision: "approved",
      }),
    ).rejects.toMatchObject({ status: 400 });

    await reviewVendorApplication(db, platform, {
      applicationId: created.applicationId,
      decision: "approved",
    });
    const approvalId = await decideCommunityVendor(db, admin, {
      communityId: COMMUNITY_A,
      vendorId: created.vendorId,
      decision: "approved",
    });
    expect(approvalId).toBeTruthy();
  });

  it("lets a pre-approved invite skip the request review queue", async () => {
    const db = openTestDb(true);
    await db.insert(users).values({
      id: "01TESTVEND0RINV00000000001",
      email: "invite.vendor@example.com",
      name: "Invite Vendor",
      platformRole: "none",
      createdAt: "2027-01-02T00:00:00.000Z",
      emailVerified: true,
      updatedAt: "2027-01-02T00:00:00.000Z",
    });
    const invite = await createVendorInvite(db, platform, {
      contactEmail: "invite.vendor@example.com",
      services: ["lawn"],
      serviceArea: "Example County",
    });
    const claimed = await claimVendorInvite(
      db,
      actor({
        userId: "01TESTVEND0RINV00000000001",
        email: "invite.vendor@example.com",
        name: "Invite Vendor",
      }),
      { token: invite.token, businessName: "Invite Lawn Co" },
    );
    const vendor = await requireVendorAccess(
      db,
      platform,
      claimed.vendorId,
      "vendor.read",
    );
    expect(vendor.platformReviewStatus).toBe("approved");
    expect(vendor.reviewedBy).toBe(platform.userId);
  });

  it("hides another vendor's profile", async () => {
    const db = openTestDb(true);
    await expect(
      requireVendorAccess(db, vendorA, "01SYNVEND0RBIZ000000000002", "vendor.read"),
    ).rejects.toMatchObject({ status: 404 });
    const own = await requireVendorAccess(
      db,
      vendorB,
      "01SYNVEND0RBIZ000000000002",
      "vendor.read",
    );
    expect(own.businessName).toBe("Other Hedge Co");
  });
});

describe("offers, tiers, and read scope", () => {
  it("lets an admin create a draft, platform save three tiers, and admin open it", async () => {
    const db = openTestDb(true);
    const offerId = await createDraftOffer(db, admin, {
      communityId: COMMUNITY_A,
      categoryId: "01SYNCATEG0RY0000000000001",
      vendorId: "01SYNVEND0RBIZ000000000001",
      title: "Three tier lawn",
      description: "Synthetic draft for tier save.",
      commitmentModes: "both",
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
    await saveTierSchedule(db, platform, {
      communityId: COMMUNITY_A,
      offerId,
      tiers: [
        {
          position: 0,
          minHouseholds: 0,
          maxHouseholds: 10,
          priceCents: 4500,
          currency: "USD",
          priceUnit: "per_visit",
          serviceLevel: "Base",
        },
        {
          position: 1,
          minHouseholds: 11,
          maxHouseholds: 20,
          priceCents: 4000,
          currency: "USD",
          priceUnit: "per_visit",
          serviceLevel: "Better",
        },
        {
          position: 2,
          minHouseholds: 21,
          maxHouseholds: null,
          priceCents: 3500,
          currency: "USD",
          priceUnit: "per_visit",
          serviceLevel: "Best",
        },
      ],
    });
    await transitionOffer(db, admin, {
      communityId: COMMUNITY_A,
      offerId,
      to: "open",
    });
    const visible = await listOffersForCommunity(db, homeowner, COMMUNITY_A);
    expect(visible.some((row) => row.id === offerId && row.status === "open")).toBe(
      true,
    );
    const opened = await getOfferForActor(db, homeowner, COMMUNITY_A, offerId);
    expect(opened.status).toBe("open");
  });

  it("hides draft offers from homeowners and blocks homeowner writes", async () => {
    const db = openTestDb(true);
    const offerId = await createDraftOffer(db, admin, {
      communityId: COMMUNITY_A,
      categoryId: "01SYNCATEG0RY0000000000001",
      vendorId: "01SYNVEND0RBIZ000000000001",
      title: "Hidden draft",
      description: "Homeowners should not see this.",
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
    const listed = await listOffersForCommunity(db, homeowner, COMMUNITY_A);
    expect(listed.some((row) => row.id === offerId)).toBe(false);
    await expect(
      getOfferForActor(db, homeowner, COMMUNITY_A, offerId),
    ).rejects.toMatchObject({ status: 404 });
    expect(authorize(homeowner, "offer.create")).toBe(false);
    await expect(
      createDraftOffer(db, homeowner, {
        communityId: COMMUNITY_A,
        categoryId: "01SYNCATEG0RY0000000000001",
        vendorId: "01SYNVEND0RBIZ000000000001",
        title: "Nope",
        description: "Homeowner cannot create.",
        commitmentModes: "hard",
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
      }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("soft-deletes replaced draft tiers instead of colliding on position", async () => {
    const db = openTestDb(true);
    const offerId = await createDraftOffer(db, admin, {
      communityId: COMMUNITY_A,
      categoryId: "01SYNCATEG0RY0000000000001",
      vendorId: "01SYNVEND0RBIZ000000000001",
      title: "Replace tiers",
      description: "Draft schedule replacement.",
      commitmentModes: "both",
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
    const first = [
      {
        position: 0,
        minHouseholds: 0,
        maxHouseholds: 1,
        priceCents: 4500,
        currency: "USD",
        priceUnit: "per_visit",
        serviceLevel: "Base",
      },
      {
        position: 1,
        minHouseholds: 2,
        maxHouseholds: null,
        priceCents: 3500,
        currency: "USD",
        priceUnit: "per_visit",
        serviceLevel: "Next",
      },
    ];
    await saveTierSchedule(db, platform, {
      communityId: COMMUNITY_A,
      offerId,
      tiers: first,
    });
    await saveTierSchedule(db, platform, {
      communityId: COMMUNITY_A,
      offerId,
      tiers: first.map((tier) => ({ ...tier, priceCents: tier.priceCents - 100 })),
    });
    const rows = await db.select().from(tiers).where(eq(tiers.offerId, offerId));
    expect(rows).toHaveLength(4);
    expect(rows.filter((row) => row.deletedAt === null)).toHaveLength(2);
    expect(
      rows.filter((row) => row.deletedAt === null).map((row) => row.priceCents).sort(),
    ).toEqual([3400, 4400]);
  });

  it("rejects creating or opening an offer on a pending category", async () => {
    const db = openTestDb(true);
    const categoryId = await createCategory(db, platform, {
      name: "Pending mulch",
      kind: "one_time",
      model: "service",
      config: { unit: "visit" },
    });
    await expect(
      createDraftOffer(db, admin, {
        communityId: COMMUNITY_A,
        categoryId,
        vendorId: "01SYNVEND0RBIZ000000000001",
        title: "Pending category offer",
        description: "Should not be created.",
        commitmentModes: "both",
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
      }),
    ).rejects.toMatchObject({ status: 400 });

    const offerId = await createDraftOffer(db, admin, {
      communityId: COMMUNITY_A,
      categoryId: "01SYNCATEG0RY0000000000001",
      vendorId: "01SYNVEND0RBIZ000000000001",
      title: "Approved then pending",
      description: "Opened after the category is pending.",
      commitmentModes: "both",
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
    await saveTierSchedule(db, platform, {
      communityId: COMMUNITY_A,
      offerId,
      tiers: [
        {
          position: 0,
          minHouseholds: 0,
          maxHouseholds: null,
          priceCents: 4500,
          currency: "USD",
          priceUnit: "per_visit",
          serviceLevel: "Base",
        },
      ],
    });
    await db
      .update(categories)
      .set({ reviewStatus: "pending" })
      .where(
        and(
          eq(categories.id, "01SYNCATEG0RY0000000000001"),
          isNull(categories.deletedAt),
        ),
      );
    await expect(
      transitionOffer(db, admin, {
        communityId: COMMUNITY_A,
        offerId,
        to: "open",
      }),
    ).rejects.toMatchObject({ status: 400 });
  });
});
