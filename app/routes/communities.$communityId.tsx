import { Link } from "react-router";
import type { Route } from "./+types/communities.$communityId";
import { getRequestServices } from "~/lib/context.server";
import { getAdminContact, getCommunityForActor } from "~/lib/communities.server";
import { requireActor, requireCommunityAccess } from "~/lib/guards.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Community · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const membership = await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "community.read",
  );
  const community = await getCommunityForActor(
    services.db,
    actor,
    params.communityId,
  );
  if (!community) {
    throw new Response("Not found", { status: 404 });
  }
  if (membership && membership.status !== "approved" && actor.platformRole !== "platform_team") {
    throw new Response(null, { status: 302, headers: { Location: "/pending" } });
  }
  const admin = await getAdminContact(services.db, community.id);
  return {
    community: { id: community.id, name: community.name, slug: community.slug },
    membership,
    admin,
    isAdmin: membership?.role === "admin" && membership.status === "approved",
    isPlatform: actor.platformRole === "platform_team",
  };
}

export default function CommunityPage({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>{loaderData.community.name}</h1>
      {loaderData.admin ? (
        <p>
          Administrator: {loaderData.admin.name} · {loaderData.admin.email}
          {loaderData.admin.phone ? ` · ${loaderData.admin.phone}` : ""}
        </p>
      ) : (
        <p>No administrator is assigned yet.</p>
      )}
      <p>
        <Link to={`/communities/${loaderData.community.id}/offers`}>Offers</Link>
        {" · "}
        {loaderData.isAdmin || loaderData.isPlatform ? (
          <>
            <Link to={`/communities/${loaderData.community.id}/admin/approvals`}>
              Approval queue
            </Link>
            {" · "}
            <Link to={`/communities/${loaderData.community.id}/admin/vendors`}>
              Vendor approvals
            </Link>
            {" · "}
          </>
        ) : null}
        <Link to={`/communities/${loaderData.community.id}/concerns`}>
          Raise a concern about the administrator
        </Link>
      </p>
      <p>
        <Link to="/">Home</Link>
      </p>
    </main>
  );
}
