import { Form, redirect, useActionData, useLoaderData } from "react-router";
import type { Route } from "./+types/sign-in";
import { getRequestServices } from "~/lib/context.server";
import { getActor } from "~/lib/guards.server";
import {
  assertSameOrigin,
  clientIp,
  errorMessage,
  parseForm,
} from "~/lib/http.server";
import { requestMagicLink, magicLinkRequestSchema } from "~/lib/magic-link.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Sign in · Who Is In" }];
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const actor = await getActor(services.auth, services.db, request);
  if (actor) {
    throw redirect("/");
  }
  const url = new URL(request.url);
  return {
    next: url.searchParams.get("next") || "/",
    error: url.searchParams.get("error"),
    sent: url.searchParams.get("sent") === "1",
  };
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const services = getRequestServices(context);
  try {
    const form = parseForm(
      magicLinkRequestSchema.extend({
        next: magicLinkRequestSchema.shape.callbackURL,
      }),
      await request.formData(),
    );
    const result = await requestMagicLink({
      auth: services.auth,
      db: services.db,
      env: services.env,
      request,
      email: form.email,
      name: form.name,
      callbackURL: form.next || "/",
      ip: clientIp(request),
    });
    return { ok: true as const, message: result.message };
  } catch (error) {
    return { ok: false as const, message: errorMessage(error) };
  }
}

export default function SignIn() {
  const loaderData = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();

  return (
    <main>
      <h1>Sign in</h1>
      <p>Who Is In uses email magic links. There is no password.</p>
      {loaderData.error ? (
        <p className="error">That sign-in link is invalid or expired.</p>
      ) : null}
      {actionData ? (
        <p className={actionData.ok ? "ok" : "error"}>{actionData.message}</p>
      ) : null}
      <Form method="post">
        <input type="hidden" name="next" value={loaderData.next} />
        <label>
          Email
          <input type="email" name="email" required autoComplete="email" />
        </label>
        <label>
          Name (only used if you are new)
          <input type="text" name="name" autoComplete="name" />
        </label>
        <button type="submit">Email me a sign-in link</button>
      </Form>
    </main>
  );
}
