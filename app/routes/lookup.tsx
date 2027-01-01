import { Form, Link, useActionData } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/lookup";
import { getRequestServices } from "~/lib/context.server";
import { lookupCommunitiesByAddress } from "~/lib/communities.server";
import { getActor } from "~/lib/guards.server";
import { assertSameOrigin, errorMessage, parseForm } from "~/lib/http.server";

const lookupSchema = z.object({
  address: z.string().trim().min(3).max(200),
});

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Address lookup · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await getActor(services.auth, services.db, request);
  return { signedIn: Boolean(actor) };
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  try {
    const form = parseForm(lookupSchema, await request.formData());
    const communities = await lookupCommunitiesByAddress(services.db, form.address);
    return { ok: true as const, address: form.address, communities };
  } catch (error) {
    return { ok: false as const, message: errorMessage(error), communities: [] };
  }
}

export default function Lookup({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<typeof action>();
  return (
    <main>
      <h1>Look up your address</h1>
      <p>
        Address lookup shows matching communities. Joining still requires a
        resident-record match or administrator approval.
      </p>
      <Form method="post">
        <label>
          Street address
          <input type="text" name="address" required />
        </label>
        <button type="submit">Find communities</button>
      </Form>
      {actionData && !actionData.ok ? <p className="error">{actionData.message}</p> : null}
      {actionData?.ok ? (
        actionData.communities.length === 0 ? (
          <p>No active community matched that address.</p>
        ) : (
          <ul>
            {actionData.communities.map((community) => (
              <li key={community.id}>
                {community.name}{" "}
                {loaderData.signedIn ? (
                  <Link to={`/enroll/${community.id}`}>Join</Link>
                ) : (
                  <Link to={`/sign-in?next=${encodeURIComponent(`/enroll/${community.id}`)}`}>
                    Sign in to join
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )
      ) : null}
    </main>
  );
}
