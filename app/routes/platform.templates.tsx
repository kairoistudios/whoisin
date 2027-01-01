import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/platform.templates";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireAuthorized } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseFormOrBadRequest } from "~/lib/http.server";
import { templateCreateSchema } from "~/lib/offer-schemas";
import { createContractTemplate, listContractTemplates } from "~/lib/offers.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Contract templates · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "template.manage");
  const templates = await listContractTemplates(services.db, actor);
  return {
    templates: templates.map((row) => ({
      id: row.id,
      version: row.version,
      bodyR2Key: row.bodyR2Key,
      sha256: row.sha256,
      legalReviewStatus: row.legalReviewStatus,
      body: row.body,
    })),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "template.manage");
  try {
    const form = parseFormOrBadRequest(templateCreateSchema, await request.formData());
    await createContractTemplate(services.db, actor, {
      categoryId: form.categoryId || null,
      vendorId: form.vendorId || null,
      version: form.version,
      bodyR2Key: form.bodyR2Key,
      sha256: form.sha256,
      body: form.body || null,
    });
    return { ok: true as const, message: "Contract template record saved." };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function PlatformTemplates({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Contract templates</h1>
      <p>
        R2 is deferred. Canonical template text is stored in D1.{" "}
        <code>body_r2_key</code> is kept for later private storage. No files are
        uploaded.
      </p>
      <p>
        <Link to="/platform">Platform team</Link>
      </p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <Form method="post">
        <label>
          Category id (optional)
          <input type="text" name="categoryId" />
        </label>
        <label>
          Vendor id (optional)
          <input type="text" name="vendorId" />
        </label>
        <label>
          Version
          <input type="number" name="version" defaultValue={1} required />
        </label>
        <label>
          Placeholder body key
          <input
            type="text"
            name="bodyR2Key"
            defaultValue="templates/placeholder-v1.txt"
            required
          />
        </label>
        <label>
          Template body (pending legal review)
          <textarea
            name="body"
            defaultValue="PLACEHOLDER TEMPLATE TEXT. Pending legal review. This is not a real contract and must not be used with real homeowners."
            rows={4}
          />
        </label>
        <label>
          SHA-256
          <input
            type="text"
            name="sha256"
            defaultValue="aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"
            required
          />
        </label>
        <button type="submit">Save template record</button>
      </Form>
      <ul>
        {loaderData.templates.map((template) => (
          <li key={template.id}>
            v{template.version} · {template.bodyR2Key} · {template.legalReviewStatus}
            {template.body ? " · D1 body stored" : ""}
          </li>
        ))}
      </ul>
    </main>
  );
}
