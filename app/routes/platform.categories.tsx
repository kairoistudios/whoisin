import { Form, Link, useActionData } from "react-router";
import type { Route } from "./+types/platform.categories";
import { getRequestServices } from "~/lib/context.server";
import { requireActor, requireAuthorized } from "~/lib/guards.server";
import {
  assertSameOrigin,
  errorMessage,
  parseFormOrBadRequest,
  parseJsonField,
} from "~/lib/http.server";
import { categoryCreateSchema, categoryReviewSchema } from "~/lib/offer-schemas";
import { createCategory, listCategories, reviewCategory } from "~/lib/offers.server";
import { z } from "zod";

const configSchema = z.record(z.string(), z.unknown());

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Categories · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "category.review");
  const categories = await listCategories(services.db, actor, false);
  return {
    categories: categories.map((row) => ({
      id: row.id,
      name: row.name,
      kind: row.kind,
      model: row.model,
      reviewStatus: row.reviewStatus,
    })),
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  requireAuthorized(actor, "category.review");
  const formData = await request.formData();
  const intent = String(formData.get("intent") ?? "");
  try {
    if (intent === "create") {
      requireAuthorized(actor, "category.create");
      const form = parseFormOrBadRequest(categoryCreateSchema, formData);
      const config = parseJsonField(configSchema, form.configJson, "Category config");
      await createCategory(services.db, actor, {
        name: form.name,
        kind: form.kind,
        model: form.model,
        config,
      });
      return { ok: true as const, message: "Category submitted for review." };
    }
    if (intent === "review") {
      const form = parseFormOrBadRequest(categoryReviewSchema, formData);
      await reviewCategory(services.db, actor, form);
      return { ok: true as const, message: `Category ${form.decision}.` };
    }
    throw new Response("Unknown action.", { status: 400 });
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function PlatformCategories({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Categories</h1>
      <p>
        <Link to="/platform">Platform team</Link>
      </p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <h2>New category</h2>
      <Form method="post">
        <input type="hidden" name="intent" value="create" />
        <label>
          Name
          <input type="text" name="name" required />
        </label>
        <label>
          Kind
          <select name="kind" required>
            <option value="recurring">recurring</option>
            <option value="one_time">one_time</option>
            <option value="subscription">subscription</option>
          </select>
        </label>
        <label>
          Model
          <select name="model" required>
            <option value="service">service</option>
            <option value="project">project</option>
          </select>
        </label>
        <label>
          Config JSON
          <textarea name="configJson" rows={3} defaultValue='{"unit":"visit"}' required />
        </label>
        <button type="submit">Create category</button>
      </Form>
      <h2>Review queue</h2>
      <ul>
        {loaderData.categories.map((category) => (
          <li key={category.id}>
            {category.name} · {category.kind} · {category.model} · {category.reviewStatus}
            {category.reviewStatus === "pending" ? (
              <Form method="post">
                <input type="hidden" name="intent" value="review" />
                <input type="hidden" name="categoryId" value={category.id} />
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
    </main>
  );
}
