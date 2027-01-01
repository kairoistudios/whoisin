import { Link } from "react-router";
import type { Route } from "./+types/pending";
import { getRequestServices } from "~/lib/context.server";
import { getAdminContact } from "~/lib/communities.server";
import { listActorMemberships, requireActor } from "~/lib/guards.server";
import { communities } from "~/db/schema";
import { eq } from "drizzle-orm";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Pending approval · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const memberships = await listActorMemberships(services.db, actor.userId);
  const pending = [];
  for (const membership of memberships.filter((row) => row.status === "pending")) {
    const community = await services.db
      .select()
      .from(communities)
      .where(eq(communities.id, membership.communityId))
      .get();
    const admin = await getAdminContact(services.db, membership.communityId);
    pending.push({
      id: membership.id,
      communityId: membership.communityId,
      communityName: community?.name ?? "Community",
      admin,
    });
  }
  return { pending };
}

export default function Pending({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Pending approval</h1>
      {loaderData.pending.length === 0 ? (
        <p>You have no memberships waiting for administrator approval.</p>
      ) : (
        <ul>
          {loaderData.pending.map((row) => (
            <li key={row.id}>
              <strong>{row.communityName}</strong> is waiting for administrator
              approval. You can see your own status here and nothing else in the
              community until you are approved.
              {row.admin ? (
                <p>
                  Administrator: {row.admin.name} · {row.admin.email}
                  {row.admin.phone ? ` · ${row.admin.phone}` : ""}
                </p>
              ) : (
                <p>No administrator is assigned yet.</p>
              )}
            </li>
          ))}
        </ul>
      )}
      <p>
        <Link to="/">Home</Link>
      </p>
    </main>
  );
}
