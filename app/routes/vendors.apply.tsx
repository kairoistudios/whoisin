import { Form, redirect, useActionData } from "react-router";
import type { Route } from "./+types/vendors.apply";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireAuthorized } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { parseServices, vendorRequestSchema } from "~/lib/offer-schemas";
import { submitVendorRequest } from "~/lib/vendors.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Vendor application · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.apply");
  return { email: actor.email };
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.apply");
  try {
    const form = parseFormOrBadRequest(vendorRequestSchema, await request.formData());
    const created = await submitVendorRequest(services.db, actor, {
      businessName: form.businessName,
      services: parseServices(form.services),
      serviceArea: form.serviceArea,
      contactEmail: form.contactEmail,
    });
    throw redirect(`/vendors/${created.vendorId}`);
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { message: errorMessage(error) };
  }
}

export default function VendorApply({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Apply as a vendor</h1>
      <p>
        Submit a request listing your services and service area. The platform team
        reviews every vendor before a community can approve them.
      </p>
      {actionData?.message ? <p className="error">{actionData.message}</p> : null}
      <Form method="post">
        <label>
          Business name
          <input type="text" name="businessName" required />
        </label>
        <label>
          Services (comma separated)
          <input type="text" name="services" required />
        </label>
        <label>
          Service area
          <input type="text" name="serviceArea" required />
        </label>
        <label>
          Contact email
          <input type="email" name="contactEmail" defaultValue={loaderData.email} required />
        </label>
        <button type="submit">Submit request</button>
      </Form>
    </main>
  );
}
