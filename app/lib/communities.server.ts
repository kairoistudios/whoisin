import { and, eq, isNull } from "drizzle-orm";
import {
  communities,
  households,
  memberships,
  residentRecords,
  users,
} from "~/db/schema";
import type { AppDb } from "~/db/types";
import { assertAuthorized, type Actor } from "./authz";
import { getMembership, listActorMemberships } from "./guards.server";
import { sha256Hex } from "./hash";
import { createId, nowIso } from "./ids";
import { normalizeAddress } from "./normalize";
import { writeAuditLog } from "./audit.server";
import { randomToken } from "./hash";

export async function listActiveCommunities(db: AppDb) {
  const rows = await db.select().from(communities).where(isNull(communities.deletedAt));
  return rows
    .filter((row) => row.status === "active")
    .map((row) => ({ id: row.id, name: row.name, slug: row.slug }));
}

export async function listVisibleCommunities(db: AppDb, actor: Actor) {
  assertAuthorized(actor, "community.list_own");
  if (actor.platformRole === "platform_team") {
    return db.select().from(communities).where(isNull(communities.deletedAt));
  }

  const own = await listActorMemberships(db, actor.userId);
  const ids = own.map((row) => row.communityId);
  if (ids.length === 0) {
    return [];
  }

  const rows = await db.select().from(communities).where(isNull(communities.deletedAt));
  return rows.filter((row) => ids.includes(row.id));
}

export async function getCommunityForActor(
  db: AppDb,
  actor: Actor,
  communityId: string,
) {
  const membership = await getMembership(db, communityId, actor.userId);
  if (actor.platformRole !== "platform_team" && !membership) {
    return null;
  }
  assertAuthorized(actor, "community.read", { communityId, membership });

  const community = await db
    .select()
    .from(communities)
    .where(and(eq(communities.id, communityId), isNull(communities.deletedAt)))
    .get();
  return community ?? null;
}

export async function getCommunityBySlug(db: AppDb, slug: string) {
  return (
    (await db
      .select()
      .from(communities)
      .where(and(eq(communities.slug, slug), isNull(communities.deletedAt)))
      .get()) ?? null
  );
}

export async function verifyInviteToken(
  db: AppDb,
  slug: string,
  token: string,
) {
  const community = await getCommunityBySlug(db, slug);
  if (!community || community.status !== "active") {
    return null;
  }
  const hash = await sha256Hex(token);
  if (hash !== community.inviteTokenHash) {
    return null;
  }
  return community;
}

export async function lookupCommunitiesByAddress(db: AppDb, address: string) {
  const normalized = normalizeAddress(address);
  const fromHouseholds = await db
    .select({
      communityId: households.communityId,
    })
    .from(households)
    .where(
      and(
        eq(households.normalizedAddress, normalized),
        isNull(households.deletedAt),
      ),
    );
  const fromResidents = await db
    .select({
      communityId: residentRecords.communityId,
    })
    .from(residentRecords)
    .where(
      and(
        eq(residentRecords.normalizedAddress, normalized),
        isNull(residentRecords.deletedAt),
      ),
    );

  const ids = [
    ...new Set([
      ...fromHouseholds.map((row) => row.communityId),
      ...fromResidents.map((row) => row.communityId),
    ]),
  ];
  if (ids.length === 0) {
    return [];
  }

  const rows = await db
    .select()
    .from(communities)
    .where(and(eq(communities.status, "active"), isNull(communities.deletedAt)));
  return rows
    .filter((row) => ids.includes(row.id))
    .map((row) => ({ id: row.id, name: row.name, slug: row.slug }));
}

export async function getAdminContact(db: AppDb, communityId: string) {
  const community = await db
    .select()
    .from(communities)
    .where(eq(communities.id, communityId))
    .get();
  if (!community?.currentAdminMembershipId) {
    return null;
  }
  const membership = await db
    .select()
    .from(memberships)
    .where(eq(memberships.id, community.currentAdminMembershipId))
    .get();
  if (!membership) {
    return null;
  }
  const user = await db
    .select()
    .from(users)
    .where(eq(users.id, membership.userId))
    .get();
  if (!user) {
    return null;
  }
  return {
    name: user.name,
    email: user.email,
    phone: user.phone,
  };
}

export async function createCommunity(
  db: AppDb,
  actor: Actor,
  input: { name: string; slug: string },
) {
  assertAuthorized(actor, "community.manage");
  const token = randomToken();
  const id = createId();
  await db.insert(communities).values({
    id,
    name: input.name,
    slug: input.slug,
    status: "active",
    inviteTokenHash: await sha256Hex(token),
    createdBy: actor.userId,
    createdAt: nowIso(),
  });
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId: id,
    action: "community.create",
    resourceType: "community",
    resourceId: id,
  });
  return { id, token };
}

export async function rotateInviteToken(
  db: AppDb,
  actor: Actor,
  communityId: string,
) {
  const membership = await getMembership(db, communityId, actor.userId);
  assertAuthorized(actor, "invite.rotate", { communityId, membership });
  const token = randomToken();
  await db
    .update(communities)
    .set({ inviteTokenHash: await sha256Hex(token) })
    .where(eq(communities.id, communityId));
  await writeAuditLog(db, {
    actorUserId: actor.userId,
    communityId,
    action: "community.invite_rotate",
    resourceType: "community",
    resourceId: communityId,
  });
  return token;
}
