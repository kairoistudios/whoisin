import { and, eq, isNull } from "drizzle-orm";
import {
  categories,
  contractTemplates,
  offers,
  tiers,
  vendors,
  type FeeConfig,
} from "~/db/schema";
import type { AppDb } from "~/db/types";
import { writeAuditLog } from "./audit.server";
import { assertAuthorized, authorize, notFound, type Actor } from "./authz";
import { getMembership, requireCommunityAccess } from "./guards.server";
import { createId, nowIso } from "./ids";
import {
  assertOfferTransition,
  isOfferStatus,
  type OfferStatus,
} from "./offer-status";
import { withdrawOpenCommitmentsForOffer } from "./commitments.server";
import { sha256Hex } from "./hash";
import { validateTierSchedule, type TierScheduleItem } from "./tiers";
import {
  isVendorApprovedForCommunity,
  isVendorUser,
  listVendorIdsForUser,
} from "./vendors.server";

function asOfferStatus(value: string): OfferStatus {
  if (!isOfferStatus(value)) {
    throw new Response("Unknown offer status.", { status: 400 });
  }
  return value;
}

export async function listCategories(db: AppDb, actor: Actor, approvedOnly: boolean) {
  assertAuthorized(actor, "category.read");
  const rows = await db.select().from(categories).where(isNull(categories.deletedAt));
  if (!approvedOnly || actor.platformRole === "platform_team") {
    return approvedOnly
      ? rows.filter((row) => row.reviewStatus === "approved")
      : rows;
  }
  return rows.filter((row) => row.reviewStatus === "approved");
}

export async function createCategory(
  db: AppDb,
  actor: Actor,
  input: {
    name: string;
    kind: "recurring" | "one_time" | "subscription";
    model: "service" | "project";
    config: Record<string, unknown>;
  },
) {
  assertAuthorized(actor, "category.create");
  const id = createId();
  await db.insert(categories).values({
    id,
    name: input.name,
    kind: input.kind,
    model: input.model,
    config: input.config,
    reviewStatus: "pending",
    createdBy: actor.userId,
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action: "category.created",
    resourceType: "category",
    resourceId: id,
  });
  return id;
}

export async function reviewCategory(
  db: AppDb,
  actor: Actor,
  input: { categoryId: string; decision: "approved" | "rejected" },
) {
  assertAuthorized(actor, "category.review");
  const category = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, input.categoryId), isNull(categories.deletedAt)))
    .get();
  if (!category) {
    notFound();
  }
  await db
    .update(categories)
    .set({ reviewStatus: input.decision })
    .where(eq(categories.id, category.id));
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action: `category.${input.decision}`,
    resourceType: "category",
    resourceId: category.id,
  });
}

export async function listContractTemplates(db: AppDb, actor: Actor) {
  assertAuthorized(actor, "template.manage");
  return db
    .select()
    .from(contractTemplates)
    .where(isNull(contractTemplates.deletedAt));
}

export async function createContractTemplate(
  db: AppDb,
  actor: Actor,
  input: {
    categoryId?: string | null;
    vendorId?: string | null;
    version: number;
    bodyR2Key: string;
    sha256?: string | null;
    body?: string | null;
  },
) {
  assertAuthorized(actor, "template.manage");
  const body = input.body?.trim() ?? "";
  if (!body) {
    throw new Response("A template body is required.", { status: 400 });
  }
  const id = createId();
  const sha256 = await sha256Hex(body);
  await db.insert(contractTemplates).values({
    id,
    categoryId: input.categoryId || null,
    vendorId: input.vendorId || null,
    version: input.version,
    bodyR2Key: input.bodyR2Key,
    body,
    sha256,
    legalReviewStatus: "not_reviewed",
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    action: "contract_template.created",
    resourceType: "contract_template",
    resourceId: id,
    metadata: { r2: "deferred" },
  });
  return id;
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

export async function listTiersForOffer(db: AppDb, offerId: string) {
  const rows = await db
    .select()
    .from(tiers)
    .where(and(eq(tiers.offerId, offerId), isNull(tiers.deletedAt)));
  return rows.sort((a, b) => a.position - b.position);
}

export async function listOffersForCommunity(
  db: AppDb,
  actor: Actor,
  communityId: string,
) {
  const membership = await requireCommunityAccess(
    db,
    actor,
    communityId,
    "offer.read",
  );
  if (
    membership &&
    membership.status !== "approved" &&
    actor.platformRole !== "platform_team"
  ) {
    throw new Response(null, { status: 302, headers: { Location: "/pending" } });
  }

  const rows = await db
    .select()
    .from(offers)
    .where(and(eq(offers.communityId, communityId), isNull(offers.deletedAt)));

  const isAdmin =
    actor.platformRole === "platform_team" ||
    (membership?.role === "admin" && membership.status === "approved");
  if (isAdmin) {
    return rows;
  }

  const vendorIds = await listVendorIdsForUser(db, actor.userId);
  return rows.filter((row) => {
    if (row.status === "open") {
      return true;
    }
    return vendorIds.includes(row.vendorId);
  });
}

export async function getOfferForActor(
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

  if (actor.platformRole === "platform_team") {
    return offer;
  }

  const vendorUser = await isVendorUser(db, offer.vendorId, actor.userId);
  if (vendorUser) {
    const approved = await isVendorApprovedForCommunity(
      db,
      communityId,
      offer.vendorId,
    );
    if (
      !authorize(actor, "offer.read", {
        communityId,
        vendorUser: true,
        vendorCommunityApproved: approved,
      })
    ) {
      notFound();
    }
    return offer;
  }

  if (!membership) {
    notFound();
  }
  if (membership.status !== "approved") {
    throw new Response(null, { status: 302, headers: { Location: "/pending" } });
  }
  assertAuthorized(actor, "offer.read", { communityId, membership });

  if (membership.role === "admin") {
    return offer;
  }
  if (offer.status !== "open") {
    notFound();
  }
  return offer;
}

export async function createDraftOffer(
  db: AppDb,
  actor: Actor,
  input: {
    communityId: string;
    categoryId: string;
    vendorId: string;
    title: string;
    description: string;
    commitmentModes: "soft" | "hard" | "both";
    feeConfig: FeeConfig;
    contractTemplateId: string;
    opensAt?: string | null;
    closesAt?: string | null;
  },
) {
  const membership = await requireCommunityAccess(
    db,
    actor,
    input.communityId,
    "offer.create",
  );

  const category = await db
    .select()
    .from(categories)
    .where(and(eq(categories.id, input.categoryId), isNull(categories.deletedAt)))
    .get();
  if (!category || category.reviewStatus !== "approved") {
    throw new Response("Offers must use a platform-approved category.", {
      status: 400,
    });
  }

  const vendor = await db
    .select()
    .from(vendors)
    .where(and(eq(vendors.id, input.vendorId), isNull(vendors.deletedAt)))
    .get();
  if (!vendor || vendor.platformReviewStatus !== "approved") {
    throw new Response("Offers must use a platform-approved vendor.", { status: 400 });
  }
  if (!(await isVendorApprovedForCommunity(db, input.communityId, input.vendorId))) {
    throw new Response("The community admin must approve the vendor first.", {
      status: 400,
    });
  }

  const template = await db
    .select()
    .from(contractTemplates)
    .where(
      and(
        eq(contractTemplates.id, input.contractTemplateId),
        isNull(contractTemplates.deletedAt),
      ),
    )
    .get();
  if (!template) {
    throw new Response("Attach a contract template record.", { status: 400 });
  }

  const id = createId();
  await db.insert(offers).values({
    id,
    communityId: input.communityId,
    categoryId: input.categoryId,
    vendorId: input.vendorId,
    title: input.title,
    description: input.description,
    commitmentModes: input.commitmentModes,
    status: "draft",
    feeConfig: input.feeConfig,
    contractTemplateId: input.contractTemplateId,
    postedByMembershipId: membership?.id ?? null,
    opensAt: input.opensAt ?? null,
    closesAt: input.closesAt ?? null,
    createdAt: nowIso(),
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "offer.created",
    resourceType: "offer",
    resourceId: id,
  });
  return id;
}

export async function saveTierSchedule(
  db: AppDb,
  actor: Actor,
  input: { communityId: string; offerId: string; tiers: TierScheduleItem[] },
) {
  assertAuthorized(actor, "tier.define", { communityId: input.communityId });
  const offer = await loadOffer(db, input.offerId);
  if (!offer || offer.communityId !== input.communityId) {
    notFound();
  }
  if (offer.status !== "draft") {
    throw new Response("Tier schedules can be edited only while the offer is draft.", {
      status: 400,
    });
  }

  const validated = validateTierSchedule(input.tiers);
  // Partial unique (offer_id, position) WHERE deleted_at IS NULL: soft-delete the
  // previous draft schedule so history stays, then insert the replacement rows.
  await db
    .update(tiers)
    .set({ deletedAt: nowIso() })
    .where(and(eq(tiers.offerId, offer.id), isNull(tiers.deletedAt)));
  for (const tier of validated) {
    await db.insert(tiers).values({
      id: createId(),
      offerId: offer.id,
      position: tier.position,
      minHouseholds: tier.minHouseholds,
      maxHouseholds: tier.maxHouseholds,
      priceCents: tier.priceCents,
      currency: tier.currency,
      priceUnit: tier.priceUnit,
      serviceLevel: tier.serviceLevel,
      duration: tier.duration ?? null,
      serviceModel: tier.serviceModel ?? null,
    });
  }
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: "offer.tiers_saved",
    resourceType: "offer",
    resourceId: offer.id,
    metadata: { tier_count: validated.length },
  });
}

export async function transitionOffer(
  db: AppDb,
  actor: Actor,
  input: {
    communityId: string;
    offerId: string;
    to: OfferStatus;
  },
) {
  const membership = await requireCommunityAccess(
    db,
    actor,
    input.communityId,
    "offer.post",
  );
  const offer = await loadOffer(db, input.offerId);
  if (!offer || offer.communityId !== input.communityId) {
    notFound();
  }
  const from = asOfferStatus(offer.status);
  assertOfferTransition(from, input.to);

  if (input.to === "open") {
    const category = await db
      .select()
      .from(categories)
      .where(and(eq(categories.id, offer.categoryId), isNull(categories.deletedAt)))
      .get();
    if (!category || category.reviewStatus !== "approved") {
      throw new Response("Offers must use a platform-approved category.", {
        status: 400,
      });
    }
    const schedule = await listTiersForOffer(db, offer.id);
    validateTierSchedule(
      schedule.map((tier) => ({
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
    );
    if (!(await isVendorApprovedForCommunity(db, input.communityId, offer.vendorId))) {
      throw new Response("The community admin must approve the vendor first.", {
        status: 400,
      });
    }
  }

  const now = nowIso();
  await db
    .update(offers)
    .set({
      status: input.to,
      postedByMembershipId:
        input.to === "open" ? (membership?.id ?? offer.postedByMembershipId) : offer.postedByMembershipId,
      opensAt: input.to === "open" ? (offer.opensAt ?? now) : offer.opensAt,
      withdrawnAt: input.to === "withdrawn" ? now : offer.withdrawnAt,
    })
    .where(eq(offers.id, offer.id));

  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: input.communityId,
    action: `offer.${input.to}`,
    resourceType: "offer",
    resourceId: offer.id,
  });

  if (input.to === "withdrawn" || input.to === "closed") {
    await withdrawOpenCommitmentsForOffer(db, {
      communityId: input.communityId,
      offerId: offer.id,
      reason: input.to === "withdrawn" ? "offer_withdrawn" : "manual",
    });
  }
}

export async function listOffersForVendor(db: AppDb, actor: Actor, vendorId: string) {
  const vendorUser = await isVendorUser(db, vendorId, actor.userId);
  if (actor.platformRole !== "platform_team" && !vendorUser) {
    notFound();
  }
  assertAuthorized(actor, "vendor.read", { vendorUser });
  const rows = await db
    .select()
    .from(offers)
    .where(and(eq(offers.vendorId, vendorId), isNull(offers.deletedAt)));
  if (actor.platformRole === "platform_team") {
    return rows;
  }

  const visible: typeof rows = [];
  for (const offer of rows) {
    const approved = await isVendorApprovedForCommunity(
      db,
      offer.communityId,
      vendorId,
    );
    if (
      authorize(actor, "offer.read", {
        communityId: offer.communityId,
        vendorUser: true,
        vendorCommunityApproved: approved,
      })
    ) {
      visible.push(offer);
    }
  }
  return visible;
}

export async function listTemplatesForOfferForm(db: AppDb) {
  return db
    .select()
    .from(contractTemplates)
    .where(isNull(contractTemplates.deletedAt));
}
