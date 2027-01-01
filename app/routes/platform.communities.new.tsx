import { Form, redirect, useActionData } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/platform.communities.new";
import { getRequestServices } from "~/lib/context.server";
import { createCommunity } from "~/lib/communities.server";
import { requireActor } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseForm } from "~/lib/http.server";

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase letters, numbers, or hyphens."),
});

export function meta(_args: Route.MetaArgs) {
  return [{ title: "New community · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  if (actor.platformRole !== "platform_team") {
    throw new Response("Forbidden", { status: 403 });
  }
  return {};
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  if (actor.platformRole !== "platform_team") {
    throw new Response("Forbidden", { status: 403 });
  }
  try {
    const form = parseForm(createSchema, await request.formData());
    const created = await createCommunity(services.db, actor, form);
    throw redirect(`/platform/communities/${created.id}?invite=${created.token}`);
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { message: errorMessage(error) };
  }
}

export default function NewCommunity() {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Set up a community</h1>
      <p>New communities are created manually by the platform team in v1.</p>
      {actionData?.message ? <p className="error">{actionData.message}</p> : null}
      <Form method="post">
        <label>
          Name
          <input type="text" name="name" required />
        </label>
        <label>
          Slug
          <input type="text" name="slug" required />
        </label>
        <button type="submit">Create community</button>
      </Form>
    </main>
  );
}
