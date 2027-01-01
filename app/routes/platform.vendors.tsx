import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/platform.vendors";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireAuthorized } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { vendorReviewSchema } from "~/lib/offer-schemas";
import {
  listVendorApplications,
  listVendorsForActor,
  reviewVendorApplication,
} from "~/lib/vendors.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Vendor review · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.review");
  const [applications, vendors] = await Promise.all([
    listVendorApplications(services.db, actor),
    listVendorsForActor(services.db, actor),
  ]);
  return {
    applications: applications.map((row) => ({
      id: row.id,
      vendorId: row.vendorId,
      source: row.source,
      contactEmail: row.contactEmail,
      serviceArea: row.serviceArea,
      services: row.services,
      status: row.status,
    })),
    vendors: vendors.map((row) => ({
      id: row.id,
      businessName: row.businessName,
      platformReviewStatus: row.platformReviewStatus,
    })),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "vendor.review");
  try {
    const form = parseFormOrBadRequest(vendorReviewSchema, await request.formData());
    await reviewVendorApplication(services.db, actor, form);
    return { ok: true as const, message: `Application ${form.decision}.` };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function PlatformVendors({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Vendor review</h1>
      <p>
        <Link to="/platform/vendors/invites/new">Create a pre-approved invite</Link>
        {" · "}
        <Link to="/platform">Platform team</Link>
      </p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <h2>Applications</h2>
      {loaderData.applications.length === 0 ? (
        <p>No vendor applications.</p>
      ) : (
        <ul>
          {loaderData.applications.map((row) => (
            <li key={row.id}>
              {row.contactEmail} · {row.source} · {row.status} · {row.serviceArea} ·{" "}
              {row.services.join(", ")}
              {row.status === "submitted" || row.status === "in_review" ? (
                <Form method="post">
                  <input type="hidden" name="applicationId" value={row.id} />
                  <button type="submit" name="decision" value="in_review">
                    Mark in review
                  </button>
                  <button type="submit" name="decision" value="approved">
                    Approve
                  </button>
                  <button type="submit" name="decision" value="rejected">
                    Reject
                  </button>
                </Form>
              ) : null}
            </li>
          ))}
        </ul>
      )}
      <h2>Vendors</h2>
      <ul>
        {loaderData.vendors.map((vendor) => (
          <li key={vendor.id}>
            <Link to={`/vendors/${vendor.id}`}>{vendor.businessName}</Link>
            {" · "}
            {vendor.platformReviewStatus}
          </li>
        ))}
      </ul>
    </main>
  );
}
