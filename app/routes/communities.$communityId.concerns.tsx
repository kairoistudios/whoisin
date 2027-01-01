import { Form, useActionData } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/communities.$communityId.concerns";
import { getRequestServices } from "~/lib/context.server";
import { raiseAdminConcern } from "~/lib/enrollment.server";
import { requireActor, requireCommunityAccess } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseForm } from "~/lib/http.server";

const concernSchema = z.object({
  body: z.string().trim().min(10).max(2000),
});

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Administrator concern · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "concern.raise",
  );
  return { communityId: params.communityId };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  const actor = await requireActor(services.auth, services.db, request);
  await requireCommunityAccess(
    services.db,
    actor,
    params.communityId,
    "concern.raise",
  );
  try {
    const form = parseForm(concernSchema, await request.formData());
    await raiseAdminConcern(services.db, actor, {
      communityId: params.communityId,
      body: form.body,
    });
    return { ok: true as const, message: "Your concern was sent to the platform team." };
  } catch (error) {
    if (error instanceof Response) {
      throw error;
    }
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function Concerns() {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Raise a concern</h1>
      <p>
        Homeowners can raise a concern about the community administrator with the
        platform team.
      </p>
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <Form method="post">
        <label>
          Concern
          <textarea name="body" required minLength={10} rows={6} />
        </label>
        <button type="submit">Submit concern</button>
      </Form>
    </main>
  );
}
