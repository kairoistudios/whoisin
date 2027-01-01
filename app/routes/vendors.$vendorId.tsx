import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/vendors.$vendorId";
import { getRequestServices } from "~/lib/context.server";
import { requireActor } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { vendorProfileSchema } from "~/lib/offer-schemas";
import { listOffersForVendor } from "~/lib/offers.server";
import {
  requestCommunityApproval,
  requireVendorAccess,
  updateVendorProfile,
} from "~/lib/vendors.server";
import { listActiveCommunities } from "~/lib/communities.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Vendor · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  const vendor = await requireVendorAccess(
    services.db,
    actor,
    params.vendorId,
    "vendor.read",
  );
  const offers = await listOffersForVendor(services.db, actor, vendor.id);
  const communityRows = await listActiveCommunities(services.db);
  return {
    vendor: {
      id: vendor.id,
      businessName: vendor.businessName,
      serviceArea: vendor.serviceArea,
      platformReviewStatus: vendor.platformReviewStatus,
    },
    offers: offers.map((offer) => ({
      id: offer.id,
      communityId: offer.communityId,
      title: offer.title,
      status: offer.status,
    })),
    communities: communityRows.map((row) => ({ id: row.id, name: row.name })),
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireVendorAccess(services.db, actor, params.vendorId, "vendor.manage");
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "profile");
  try {
    if (intent === "profile") {
      const form = parseFormOrBadRequest(vendorProfileSchema, formData);
      await updateVendorProfile(services.db, actor, {
        vendorId: params.vendorId,
        businessName: form.businessName,
        serviceArea: form.serviceArea,
      });
      return { ok: true as const, message: "Vendor profile updated." };
    }
    if (intent === "request_community") {
      const communityId = String(formData.get("communityId") ?? "");
      if (!communityId) {
        throw new Response("Choose a community.", { status: 400 });
      }
      await requestCommunityApproval(services.db, actor, {
        vendorId: params.vendorId,
        communityId,
      });
      return { ok: true as const, message: "Community approval requested." };
    }
    throw new Response("Unknown action.", { status: 400 });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function VendorProfile({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>{loaderData.vendor.businessName}</h1>
      <p>
        Service area: {loaderData.vendor.serviceArea}. Platform review:{" "}
        {loaderData.vendor.platformReviewStatus}.
      </p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <h2>Profile</h2>
      <Form method="post">
        <input type="hidden" name="intent" value="profile" />
        <label>
          Business name
          <input
            type="text"
            name="businessName"
            defaultValue={loaderData.vendor.businessName}
            required
          />
        </label>
        <label>
          Service area
          <input
            type="text"
            name="serviceArea"
            defaultValue={loaderData.vendor.serviceArea}
            required
          />
        </label>
        <button type="submit">Save profile</button>
      </Form>
      {loaderData.vendor.platformReviewStatus === "approved" ? (
        <>
          <h2>Request community approval</h2>
          <Form method="post">
            <input type="hidden" name="intent" value="request_community" />
            <label>
              Community
              <select name="communityId" required>
                {loaderData.communities.map((community) => (
                  <option key={community.id} value={community.id}>
                    {community.name}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit">Request approval</button>
          </Form>
        </>
      ) : null}
      <h2>Your offers</h2>
      {loaderData.offers.length === 0 ? (
        <p>No offers yet.</p>
      ) : (
        <ul>
          {loaderData.offers.map((offer) => (
            <li key={offer.id}>
              <Link to={`/communities/${offer.communityId}/offers/${offer.id}`}>
                {offer.title}
              </Link>
              {" · "}
              {offer.status}
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
