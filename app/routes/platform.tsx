import { Link } from "react-router";
import type { Route } from "./+types/platform";
import { getRequestServices } from "~/lib/context.server";
import { listVisibleCommunities } from "~/lib/communities.server";
import { requireActor, requireAuthorized } from "~/lib/guards.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Platform team · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "community.manage");
  const communities = await listVisibleCommunities(services.db, actor);
  return {
    communities: communities.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      status: row.status,
    })),
  };
}

export default function Platform({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Platform team</h1>
      <p>
        <Link to="/platform/communities/new">Set up a community</Link>
        {" · "}
        <Link to="/platform/vendors">Review vendors</Link>
        {" · "}
        <Link to="/platform/categories">Review categories</Link>
        {" · "}
        <Link to="/platform/templates">Contract templates</Link>
      </p>
      <ul>
        {loaderData.communities.map((community) => (
          <li key={community.id}>
            <Link to={`/platform/communities/${community.id}`}>{community.name}</Link>
            {" · "}
            {community.status}
          </li>
        ))}
      </ul>
    </main>
  );
}
