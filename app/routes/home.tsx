import { Form, Link } from "react-router";
import type { Route } from "./+types/home";
import { getRequestServices } from "~/lib/context.server";
import { listVisibleCommunities } from "~/lib/communities.server";
import { getActor, listActorMemberships } from "~/lib/guards.server";
import { listVendorsForActor } from "~/lib/vendors.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await getActor(services.auth, services.db, request);
  if (!actor) {
    return {
      environment: services.env.ENVIRONMENT,
      actor: null,
      communities: [],
      memberships: [],
      vendors: [],
    };
  }
  const [communities, memberships, vendors] = await Promise.all([
    listVisibleCommunities(services.db, actor),
    listActorMemberships(services.db, actor.userId),
    listVendorsForActor(services.db, actor),
  ]);
  return {
    environment: services.env.ENVIRONMENT,
    actor: { name: actor.name, email: actor.email, platformRole: actor.platformRole },
    communities: communities.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
    })),
    memberships: memberships.map((row) => ({
      communityId: row.communityId,
      status: row.status,
      role: row.role,
    })),
    vendors: vendors.map((row) => ({
      id: row.id,
      businessName: row.businessName,
    })),
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Who Is In</h1>
      <p>
        Group buying for homeowner communities. This preview is running in the{" "}
        <code>{loaderData.environment}</code> environment.
      </p>
      {loaderData.actor ? (
        <>
          <p>
            Signed in as {loaderData.actor.name} ({loaderData.actor.email}).
          </p>
          <Form method="post" action="/sign-out">
            <button type="submit">Sign out</button>
          </Form>
          <h2>Your communities</h2>
          {loaderData.communities.length === 0 ? (
            <p>You are not in a community yet.</p>
          ) : (
            <ul>
              {loaderData.communities.map((community) => {
                const membership = loaderData.memberships.find(
                  (row) => row.communityId === community.id,
                );
                return (
                  <li key={community.id}>
                    <Link to={`/communities/${community.id}`}>{community.name}</Link>
                    {membership ? ` · ${membership.role} · ${membership.status}` : ""}
                  </li>
                );
              })}
            </ul>
          )}
          <p>
            <Link to="/lookup">Look up a community by address</Link>
            {" · "}
            <Link to="/pending">Pending memberships</Link>
            {" · "}
            <Link to="/vendors/apply">Apply as a vendor</Link>
            {loaderData.actor.platformRole === "platform_team" ? (
              <>
                {" · "}
                <Link to="/platform">Platform team</Link>
              </>
            ) : null}
          </p>
          {loaderData.vendors.length > 0 ? (
            <>
              <h2>Your vendors</h2>
              <ul>
                {loaderData.vendors.map((vendor) => (
                  <li key={vendor.id}>
                    <Link to={`/vendors/${vendor.id}`}>{vendor.businessName}</Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      ) : (
        <p>
          <Link to="/sign-in">Sign in</Link>
          {" · "}
          <Link to="/lookup">Look up a community by address</Link>
        </p>
      )}
      <p>
        Health check: <a href="/api/health">/api/health</a>
      </p>
    </main>
  );
}
