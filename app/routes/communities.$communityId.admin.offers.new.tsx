import { Form, redirect, useActionData } from "react-router";
import type { Route } from "./+types/communities.$communityId.admin.offers.new";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireCommunityAccess } from "~/lib/guards.server";
import {
  assertSameOrigin,
  errorMessage,
  parseFormOrBadRequest,
  parseJsonField,
} from "~/lib/http.server";
import { feeConfigSchema, offerFieldsSchema, optionalIso } from "~/lib/offer-schemas";
import {
  createDraftOffer,
  listCategories,
  listTemplatesForOfferForm,
} from "~/lib/offers.server";
import { listCommunityVendorApprovals } from "~/lib/vendors.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "New offer · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(services.db, actor, params.communityId, "offer.create");
  const [categories, templates, vendorState] = await Promise.all([
    listCategories(services.db, actor, true),
    listTemplatesForOfferForm(services.db),
    listCommunityVendorApprovals(services.db, actor, params.communityId),
  ]);
  const approvedVendorIds = new Set(
    vendorState.approvals
      .filter((row) => row.status === "approved")
      .map((row) => row.vendorId),
  );
  return {
    communityId: params.communityId,
    categories: categories.map((row) => ({ id: row.id, name: row.name })),
    templates: templates.map((row) => ({
      id: row.id,
      label: `v${row.version} · ${row.bodyR2Key}`,
    })),
    vendors: vendorState.approvedVendors
      .filter((vendor) => approvedVendorIds.has(vendor.id))
      .map((vendor) => ({ id: vendor.id, businessName: vendor.businessName })),
  };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(services.db, actor, params.communityId, "offer.create");
  try {
    const form = parseFormOrBadRequest(offerFieldsSchema, await request.formData());
    const feeConfig = parseJsonField(feeConfigSchema, form.feeConfigJson, "Fee config");
    const offerId = await createDraftOffer(services.db, actor, {
      communityId: params.communityId,
      categoryId: form.categoryId,
      vendorId: form.vendorId,
      title: form.title,
      description: form.description,
      commitmentModes: form.commitmentModes,
      feeConfig,
      contractTemplateId: form.contractTemplateId,
      opensAt: optionalIso(form.opensAt),
      closesAt: optionalIso(form.closesAt),
    });
    throw redirect(
      `/communities/${params.communityId}/admin/offers/${offerId}`,
    );
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { message: errorMessage(error) };
  }
}

export default function NewOffer({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Create a draft offer</h1>
      <p>The community admin posts the offer after the platform team saves a valid tier schedule.</p>
      {actionData?.message ? <p className="error">{actionData.message}</p> : null}
      <Form method="post">
        <label>
          Title
          <input type="text" name="title" required />
        </label>
        <label>
          Description
          <textarea name="description" rows={4} required />
        </label>
        <label>
          Category
          <select name="categoryId" required>
            {loaderData.categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Vendor
          <select name="vendorId" required>
            {loaderData.vendors.map((vendor) => (
              <option key={vendor.id} value={vendor.id}>
                {vendor.businessName}
              </option>
            ))}
          </select>
        </label>
        <label>
          Commitment modes
          <select name="commitmentModes" required>
            <option value="both">both</option>
            <option value="soft">soft</option>
            <option value="hard">hard</option>
          </select>
        </label>
        <label>
          Contract template
          <select name="contractTemplateId" required>
            {loaderData.templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          Opens at (optional ISO)
          <input type="text" name="opensAt" />
        </label>
        <label>
          Closes at (optional ISO)
          <input type="text" name="closesAt" />
        </label>
        <label>
          Fee config JSON
          <textarea
            name="feeConfigJson"
            rows={4}
            defaultValue='{"scenarios":[{"scenario":"pilot_offplatform","payer":"homeowner","type":"flat","amount":0}]}'
            required
          />
        </label>
        <button type="submit">Save draft</button>
      </Form>
    </main>
  );
}
