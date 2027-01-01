import { Form, redirect, useActionData } from "react-router";
import type { Route } from "./+types/vendors.invite.$token";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireAuthorized } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { vendorInviteClaimSchema } from "~/lib/offer-schemas";
import { claimVendorInvite, getInviteByToken } from "~/lib/vendors.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Vendor invite · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.invite");
  const invite = await getInviteByToken(services.db, params.token);
  if (!invite) {
    throw new Response("Not found", { status: 404 });
  }
  return {
    email: invite.contactEmail,
    serviceArea: invite.serviceArea,
    services: invite.services,
    claimed: Boolean(invite.vendorId),
    matchesEmail: invite.contactEmail === actor.email,
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.invite");
  try {
    const form = parseFormOrBadRequest(vendorInviteClaimSchema, await request.formData());
    const claimed = await claimVendorInvite(services.db, actor, {
      token: params.token,
      businessName: form.businessName,
    });
    throw redirect(`/vendors/${claimed.vendorId}`);
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { message: errorMessage(error) };
  }
}

export default function VendorInvite({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Pre-approved vendor invite</h1>
      <p>
        Invited email: {loaderData.email}. Service area: {loaderData.serviceArea}.
        Services: {loaderData.services.join(", ")}.
      </p>
      {loaderData.claimed ? <p>This invite has already been used.</p> : null}
      {!loaderData.matchesEmail ? (
        <p className="error">Sign in with the invited email address to continue.</p>
      ) : null}
      {actionData?.message ? <p className="error">{actionData.message}</p> : null}
      {!loaderData.claimed && loaderData.matchesEmail ? (
        <Form method="post">
          <label>
            Business name
            <input type="text" name="businessName" required />
          </label>
          <button type="submit">Accept invite</button>
        </Form>
      ) : null}
    </main>
  );
}
