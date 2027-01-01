import { Form, useActionData } from "react-router";
import type { Route } from "./+types/communities.$communityId.admin.vendors";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireCommunityAccess } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { communityVendorDecisionSchema } from "~/lib/offer-schemas";
import {
  decideCommunityVendor,
  listCommunityVendorApprovals,
} from "~/lib/vendors.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Vendor approvals · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "vendor.community_approve",
  );
  const { approvals, approvedVendors } = await listCommunityVendorApprovals(
    services.db,
    actor,
    params.communityId,
  );
  const approvalByVendor = new Map(approvals.map((row) => [row.vendorId, row]));
  return {
    communityId: params.communityId,
    vendors: approvedVendors.map((vendor) => ({
      id: vendor.id,
      businessName: vendor.businessName,
      serviceArea: vendor.serviceArea,
      status: approvalByVendor.get(vendor.id)?.status ?? "not_requested",
    })),
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "vendor.community_approve",
  );
  try {
    const form = parseFormOrBadRequest(
      communityVendorDecisionSchema,
      await request.formData(),
    );
    await decideCommunityVendor(services.db, actor, {
      communityId: params.communityId,
      vendorId: form.vendorId,
      decision: form.decision,
    });
    return { ok: true as const, message: `Vendor ${form.decision}.` };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function CommunityVendorApprovals({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Vendor approvals</h1>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      {loaderData.vendors.length === 0 ? (
        <p>No platform-approved vendors yet.</p>
      ) : (
        <ul>
          {loaderData.vendors.map((vendor) => (
            <li key={vendor.id}>
              {vendor.businessName} · {vendor.serviceArea} · {vendor.status}
              <Form method="post">
                <input type="hidden" name="vendorId" value={vendor.id} />
                <button type="submit" name="decision" value="approved">
                  Approve
                </button>
                <button type="submit" name="decision" value="rejected">
                  Reject
                </button>
                <button type="submit" name="decision" value="revoked">
                  Revoke
                </button>
              </Form>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
