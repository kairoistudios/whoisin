import { Link } from "react-router";
import type { Route } from "./+types/communities.$communityId.offers";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireCommunityAccess } from "~/lib/guards.server";
import { listOffersForCommunity } from "~/lib/offers.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Offers · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const membership = await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "offer.read",
  );
  const offers = await listOffersForCommunity(
    services.db,
    actor,
    params.communityId,
  );
  return {
    communityId: params.communityId,
    isAdmin:
      actor.platformRole === "platform_team" ||
      (membership?.role === "admin" && membership.status === "approved"),
    offers: offers.map((offer) => ({
      id: offer.id,
      title: offer.title,
      status: offer.status,
      commitmentModes: offer.commitmentModes,
    })),
  };
}

export default function CommunityOffers({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Offers</h1>
      {loaderData.isAdmin ? (
        <p>
          <Link to={`/communities/${loaderData.communityId}/admin/offers/new`}>
            Create a draft offer
          </Link>
          {" · "}
          <Link to={`/communities/${loaderData.communityId}/admin/vendors`}>
            Vendor approvals
          </Link>
        </p>
      ) : null}
      {loaderData.offers.length === 0 ? (
        <p>No offers to show.</p>
      ) : (
        <ul>
          {loaderData.offers.map((offer) => (
            <li key={offer.id}>
              <Link to={`/communities/${loaderData.communityId}/offers/${offer.id}`}>
                {offer.title}
              </Link>
              {" · "}
              {offer.status} · {offer.commitmentModes}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
