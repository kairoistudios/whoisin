import { Form, useActionData } from "react-router";
import type { Route } from "./+types/communities.$communityId.admin.offers.$offerId";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireCommunityAccess } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage } from "~/lib/http.server";
import { parseTiersFromForm } from "~/lib/offer-schemas";
import {
  getOfferForActor,
  listTiersForOffer,
  saveTierSchedule,
  transitionOffer,
} from "~/lib/offers.server";
import { isOfferStatus } from "~/lib/offer-status";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Manage offer · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(services.db, actor, params.communityId, "offer.manage");
  const offer = await getOfferForActor(
    services.db,
    actor,
    params.communityId,
    params.offerId,
  );
  const schedule = await listTiersForOffer(services.db, offer.id);
  return {
    communityId: params.communityId,
    canDefineTiers: actor.platformRole === "platform_team",
    offer: {
      id: offer.id,
      title: offer.title,
      status: offer.status,
    },
    tiers: schedule.map((tier) => ({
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

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(services.db, actor, params.communityId, "offer.manage");
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");
  try {
    if (intent === "tiers") {
      await saveTierSchedule(services.db, actor, {
        communityId: params.communityId,
        offerId: params.offerId,
        tiers: parseTiersFromForm(formData),
      });
      return { ok: true as const, message: "Tier schedule saved." };
    }
    if (intent === "transition") {
      const to = String(formData.get("to") ?? "");
      if (!isOfferStatus(to)) {
        throw new Response("Unknown offer status.", { status: 400 });
      }
      await transitionOffer(services.db, actor, {
        communityId: params.communityId,
        offerId: params.offerId,
        to,
      });
      return { ok: true as const, message: `Offer ${to}.` };
    }
    throw new Response("Unknown action.", { status: 400 });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function ManageOffer({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  const tierCount = Math.max(loaderData.tiers.length, 3);
  return (
    <main>
      <h1>{loaderData.offer.title}</h1>
      <p>Status: {loaderData.offer.status}</p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}

      {loaderData.offer.status === "draft" ? (
        <Form method="post">
          <input type="hidden" name="intent" value="transition" />
          <button type="submit" name="to" value="open">
            Open offer
          </button>
        </Form>
      ) : null}
      {loaderData.offer.status === "open" ? (
        <Form method="post">
          <input type="hidden" name="intent" value="transition" />
          <button type="submit" name="to" value="closed">
            Close offer
          </button>
          <button type="submit" name="to" value="withdrawn">
            Withdraw offer
          </button>
        </Form>
      ) : null}

      <h2>Tier schedule</h2>
      {loaderData.tiers.length === 0 ? <p>No tiers saved yet.</p> : null}
      <ul>
        {loaderData.tiers.map((tier) => (
          <li key={tier.position}>
            {tier.position}: {tier.minHouseholds}–
            {tier.maxHouseholds ?? "open"} · {tier.priceCents} {tier.currency}
          </li>
        ))}
      </ul>

      {loaderData.canDefineTiers && loaderData.offer.status === "draft" ? (
        <Form method="post">
          <input type="hidden" name="intent" value="tiers" />
          <label>
            Tier count
            <input type="number" name="tierCount" defaultValue={tierCount} required />
          </label>
          {Array.from({ length: tierCount }, (_, index) => {
            const tier = loaderData.tiers[index];
            return (
              <fieldset key={index}>
                <legend>Tier {index}</legend>
                <input type="hidden" name={`position_${index}`} value={index} />
                <label>
                  Min households
                  <input
                    type="number"
                    name={`minHouseholds_${index}`}
                    defaultValue={tier?.minHouseholds ?? (index === 0 ? 0 : "")}
                    required
                  />
                </label>
                <label>
                  Max households (blank if open-ended)
                  <input
                    type="number"
                    name={`maxHouseholds_${index}`}
                    defaultValue={tier?.maxHouseholds ?? ""}
                  />
                </label>
                <label>
                  Price cents
                  <input
                    type="number"
                    name={`priceCents_${index}`}
                    defaultValue={tier?.priceCents ?? ""}
                    required
                  />
                </label>
                <label>
                  Currency
                  <input
                    type="text"
                    name={`currency_${index}`}
                    defaultValue={tier?.currency ?? "USD"}
                    required
                  />
                </label>
                <label>
                  Price unit
                  <input
                    type="text"
                    name={`priceUnit_${index}`}
                    defaultValue={tier?.priceUnit ?? "per_visit"}
                    required
                  />
                </label>
                <label>
                  Service level
                  <input
                    type="text"
                    name={`serviceLevel_${index}`}
                    defaultValue={tier?.serviceLevel ?? ""}
                    required
                  />
                </label>
                <label>
                  Duration
                  <input
                    type="text"
                    name={`duration_${index}`}
                    defaultValue={tier?.duration ?? ""}
                  />
                </label>
                <label>
                  Service model
                  <input
                    type="text"
                    name={`serviceModel_${index}`}
                    defaultValue={tier?.serviceModel ?? ""}
                  />
                </label>
              </fieldset>
            );
          })}
          <button type="submit">Save tiers</button>
        </Form>
      ) : (
        <p>Tier schedules are defined by the platform team while the offer is draft.</p>
      )}
    </main>
  );
}
