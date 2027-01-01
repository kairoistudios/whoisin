import { Form, useActionData } from "react-router";
import type { Route } from "./+types/platform.vendors.invites.new";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireAuthorized } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { parseServices, vendorInviteCreateSchema } from "~/lib/offer-schemas";
import { createVendorInvite } from "~/lib/vendors.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Vendor invite · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.review");
  return {};
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.review");
  try {
    const form = parseFormOrBadRequest(vendorInviteCreateSchema, await request.formData());
    const created = await createVendorInvite(services.db, actor, {
      contactEmail: form.contactEmail,
      services: parseServices(form.services),
      serviceArea: form.serviceArea,
    });
    return {
      ok: true as const,
      message: `Invite link: /vendors/invite/${created.token}`,
    };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function NewVendorInvite() {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Pre-approved vendor invite</h1>
      <p>The invited vendor claims this link after signing in with the invited email.</p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <Form method="post">
        <label>
          Contact email
          <input type="email" name="contactEmail" required />
        </label>
        <label>
          Services (comma separated)
          <input type="text" name="services" required />
        </label>
        <label>
          Service area
          <input type="text" name="serviceArea" required />
        </label>
        <button type="submit">Create invite</button>
      </Form>
    </main>
  );
}
