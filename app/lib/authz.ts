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
  | "invite.rotate"
  | "vendor.apply"
  | "vendor.invite"
  | "vendor.review"
  | "vendor.read"
  | "vendor.manage"
  | "vendor.community_request"
  | "vendor.community_approve"
  | "category.create"
  | "category.review"
  | "category.read"
  | "offer.read"
  | "offer.create"
  | "offer.manage"
  | "offer.post"
  | "tier.define"
  | "template.manage"
  | "commitment.read"
  | "commitment.create"
  | "commitment.lock"
  | "commitment.cancel"
  | "commitment.withdraw"
  | "contract_check.create"
  | "contract.read"
  | "contract.sign"
  | "contract.download";

export type AuthzResource = {
  communityId?: string;
  membership?: MembershipView | null;
  ownerUserId?: string;
  vendorUser?: boolean;
  vendorCommunityApproved?: boolean;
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
    // Platform team may read contracts, but signing is a household act.
    if (action === "contract.sign") {
      return Boolean(
        resource.membership?.status === "approved" &&
          resource.membership.householdId,
      );
    }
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
    case "vendor.review":
    case "category.create":
    case "category.review":
    case "tier.define":
    case "template.manage":
      return false;
    case "vendor.apply":
    case "vendor.invite":
    case "category.read":
      return true;
    case "vendor.read":
    case "vendor.manage":
    case "vendor.community_request":
      return Boolean(resource.vendorUser);
    case "vendor.community_approve":
    case "offer.create":
    case "offer.manage":
    case "offer.post":
      return Boolean(approved && membership?.role === "admin");
    case "offer.read":
      if (resource.vendorUser) {
        return Boolean(resource.vendorCommunityApproved);
      }
      return Boolean(approved);
    case "commitment.read":
      return Boolean(approved || resource.vendorUser);
    case "commitment.create":
    case "commitment.lock":
    case "commitment.cancel":
    case "commitment.withdraw":
    case "contract_check.create":
    case "contract.sign":
      return Boolean(approved && membership?.householdId);
    case "contract.read":
    case "contract.download":
      return Boolean(approved || resource.vendorUser);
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
