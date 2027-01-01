import { Link } from "react-router";
import type { Route } from "./+types/communities.$communityId.offers.$offerId";
import { getRequestServices } from "~/lib/context.server";
import { requireActor } from "~/lib/guards.server";
import { getOfferForActor, listTiersForOffer } from "~/lib/offers.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Offer · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const offer = await getOfferForActor(
    services.db,
    actor,
    params.communityId,
    params.offerId,
  );
  const schedule = await listTiersForOffer(services.db, offer.id);
  return {
    communityId: params.communityId,
    offer: {
      id: offer.id,
      title: offer.title,
      description: offer.description,
      status: offer.status,
      commitmentModes: offer.commitmentModes,
      opensAt: offer.opensAt,
      closesAt: offer.closesAt,
      feeConfig: offer.feeConfig,
    },
    tiers: schedule.map((tier) => ({
      id: tier.id,
      position: tier.position,
      minHouseholds: tier.minHouseholds,
      maxHouseholds: tier.maxHouseholds,
      priceCents: tier.priceCents,
      currency: tier.currency,
      priceUnit: tier.priceUnit,
      serviceLevel: tier.serviceLevel,
      duration: tier.duration,
      serviceModel: tier.serviceModel,
    })),
  };
}

export default function OfferDetail({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>{loaderData.offer.title}</h1>
      <p>{loaderData.offer.description}</p>
      <p>
        Status: {loaderData.offer.status}. Commitment modes:{" "}
        {loaderData.offer.commitmentModes}.
      </p>
      {loaderData.offer.opensAt ? <p>Opens: {loaderData.offer.opensAt}</p> : null}
      {loaderData.offer.closesAt ? <p>Closes: {loaderData.offer.closesAt}</p> : null}
      <h2>Tier schedule</h2>
      <ul>
        {loaderData.tiers.map((tier) => (
          <li key={tier.id}>
            Tier {tier.position}: {tier.minHouseholds}
            {tier.maxHouseholds === null ? "+" : `–${tier.maxHouseholds}`} households ·{" "}
            {tier.priceCents} {tier.currency} {tier.priceUnit} · {tier.serviceLevel}
            {tier.duration ? ` · ${tier.duration}` : ""}
            {tier.serviceModel ? ` · ${tier.serviceModel}` : ""}
          </li>
        ))}
      </ul>
      <h2>Fee config</h2>
      <ul>
        {loaderData.offer.feeConfig.scenarios.map((scenario) => (
          <li key={scenario.scenario}>
            {scenario.scenario}: {scenario.payer} pays {scenario.amount} ({scenario.type})
          </li>
        ))}
      </ul>
      <p>
        <Link to={`/communities/${loaderData.communityId}/offers`}>Back to offers</Link>
      </p>
    </main>
  );
}
