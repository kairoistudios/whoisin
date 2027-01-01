import { and, eq, isNull } from "drizzle-orm";
import { memberships, users } from "~/db/schema";
import type { AppDb } from "~/db/types";
import type { Auth } from "./auth.server";
import {
  assertAuthorized,
  notFound,
  type Actor,
  type AuthzAction,
  type AuthzResource,
  type MembershipView,
} from "./authz";

export async function getActor(
  auth: Auth,
  db: AppDb,
  request: Request,
): Promise<Actor | null> {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user?.id) {
    return null;
  }

  const row = await db
    .select()
    .from(users)
    .where(and(eq(users.id, session.user.id), isNull(users.deletedAt)))
    .get();

  if (!row || row.disabledAt) {
    return null;
  }

  return {
    userId: row.id,
    email: row.email,
    name: row.name,
    platformRole: row.platformRole === "platform_team" ? "platform_team" : "none",
    disabledAt: row.disabledAt,
  };
}

export async function requireActor(
  auth: Auth,
  db: AppDb,
  request: Request,
): Promise<Actor> {
  const actor = await getActor(auth, db, request);
  if (!actor) {
    throw new Response(null, {
      status: 302,
      headers: { Location: `/sign-in?next=${encodeURIComponent(new URL(request.url).pathname)}` },
    });
  }
  return actor;
}

export async function getMembership(
  db: AppDb,
  communityId: string,
  userId: string,
): Promise<MembershipView | null> {
  const row = await db
    .select()
    .from(memberships)
    .where(
      and(
        eq(memberships.communityId, communityId),
        eq(memberships.userId, userId),
        isNull(memberships.deletedAt),
      ),
    )
    .get();

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    communityId: row.communityId,
    userId: row.userId,
    householdId: row.householdId,
    role: row.role === "admin" ? "admin" : "homeowner",
    status:
      row.status === "approved" || row.status === "rejected" ? row.status : "pending",
  };
}

export async function requireCommunityAccess(
  db: AppDb,
  actor: Actor,
  communityId: string,
  action: AuthzAction,
): Promise<MembershipView | null> {
  const membership = await getMembership(db, communityId, actor.userId);
  if (actor.platformRole !== "platform_team" && !membership) {
    notFound();
  }
  assertAuthorized(actor, action, { communityId, membership });
  return membership;
}

export function requireAuthorized(
  actor: Actor,
  action: AuthzAction,
  resource: AuthzResource = {},
): void {
  assertAuthorized(actor, action, resource);
}

export async function listActorMemberships(db: AppDb, userId: string) {
  return db
    .select()
    .from(memberships)
    .where(and(eq(memberships.userId, userId), isNull(memberships.deletedAt)));
}
