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
  route("communities/:communityId", "routes/communities.$communityId.tsx"),
  route(
    "communities/:communityId/admin/approvals",
    "routes/communities.$communityId.admin.approvals.tsx",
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
] satisfies RouteConfig;
