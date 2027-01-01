import { type RouteConfig, index, route } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("api/health", "routes/api.health.ts"),
  route("api/auth/*", "routes/api.auth.$.ts"),
  route("sign-in", "routes/sign-in.tsx"),
  route("verify", "routes/verify.tsx"),
  route("sign-out", "routes/sign-out.tsx"),
  route("lookup", "routes/lookup.tsx"),
  route("join/:slug", "routes/join.$slug.tsx"),
  route("enroll/:communityId", "routes/enroll.$communityId.tsx"),
  route("pending", "routes/pending.tsx"),
  route("vendors/apply", "routes/vendors.apply.tsx"),
  route("vendors/invite/:token", "routes/vendors.invite.$token.tsx"),
  route("vendors/:vendorId", "routes/vendors.$vendorId.tsx"),
  route("communities/:communityId", "routes/communities.$communityId.tsx"),
  route("communities/:communityId/offers", "routes/communities.$communityId.offers.tsx"),
  route(
    "communities/:communityId/offers/:offerId",
    "routes/communities.$communityId.offers.$offerId.tsx",
  ),
  route(
    "communities/:communityId/contracts/:contractId",
    "routes/communities.$communityId.contracts.$contractId.tsx",
  ),
  route(
    "communities/:communityId/contracts/:contractId/document",
    "routes/communities.$communityId.contracts.$contractId.document.ts",
  ),
  route(
    "communities/:communityId/admin/approvals",
    "routes/communities.$communityId.admin.approvals.tsx",
  ),
  route(
    "communities/:communityId/admin/vendors",
    "routes/communities.$communityId.admin.vendors.tsx",
  ),
  route(
    "communities/:communityId/admin/offers/new",
    "routes/communities.$communityId.admin.offers.new.tsx",
  ),
  route(
    "communities/:communityId/admin/offers/:offerId",
    "routes/communities.$communityId.admin.offers.$offerId.tsx",
  ),
  route(
    "communities/:communityId/concerns",
    "routes/communities.$communityId.concerns.tsx",
  ),
  route("platform", "routes/platform.tsx"),
  route("platform/communities/new", "routes/platform.communities.new.tsx"),
  route(
    "platform/communities/:communityId",
    "routes/platform.communities.$communityId.tsx",
  ),
  route("platform/vendors", "routes/platform.vendors.tsx"),
  route("platform/vendors/invites/new", "routes/platform.vendors.invites.new.tsx"),
  route("platform/categories", "routes/platform.categories.tsx"),
  route("platform/templates", "routes/platform.templates.tsx"),
] satisfies RouteConfig;
