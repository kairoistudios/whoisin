export type Actor = {
  userId: string;
  email: string;
  name: string;
  platformRole: "none" | "platform_team";
  disabledAt: string | null;
};

export type MembershipView = {
  id: string;
  communityId: string;
  userId: string;
  householdId: string | null;
  role: "homeowner" | "admin";
  status: "pending" | "approved" | "rejected";
};

export type AuthzAction =
  | "community.list_own"
  | "community.read"
  | "community.manage"
  | "membership.request"
  | "membership.read_own"
  | "membership.approve"
  | "admin.change"
  | "concern.raise"
  | "concern.review"
  | "resident.import"
  | "invite.rotate";

export type AuthzResource = {
  communityId?: string;
  membership?: MembershipView | null;
  ownerUserId?: string;
};

export function authorize(
  actor: Actor | null,
  action: AuthzAction,
  resource: AuthzResource = {},
): boolean {
  if (!actor || actor.disabledAt) {
    return false;
  }

  if (actor.platformRole === "platform_team") {
    return true;
  }

  const membership = resource.membership ?? null;
  const approved = membership?.status === "approved";

  switch (action) {
    case "community.list_own":
    case "membership.read_own":
    case "membership.request":
      return true;
    case "community.read":
      return Boolean(membership);
    case "membership.approve":
    case "invite.rotate":
      return Boolean(approved && membership?.role === "admin");
    case "concern.raise":
      return Boolean(membership && membership.status !== "rejected");
    case "concern.review":
      return Boolean(approved && membership?.role === "admin");
    case "community.manage":
    case "admin.change":
    case "resident.import":
      return false;
    default:
      return false;
  }
}

export function forbidden(): never {
  throw new Response("Forbidden", { status: 403 });
}

export function notFound(): never {
  throw new Response("Not found", { status: 404 });
}

export function assertAuthorized(
  actor: Actor | null,
  action: AuthzAction,
  resource: AuthzResource = {},
): void {
  if (!authorize(actor, action, resource)) {
    forbidden();
  }
}
