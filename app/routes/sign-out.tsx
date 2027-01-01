import { Form, redirect } from "react-router";
import type { Route } from "./+types/sign-out";
import { getRequestServices } from "~/lib/context.server";
import { assertSameOrigin } from "~/lib/http.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Sign out · Who Is In" }];
}

export async function action({ request, context }: Route.ActionArgs) {
  assertSameOrigin(request);
  const { auth } = getRequestServices(context);
  const response = await auth.api.signOut({
    headers: request.headers,
    asResponse: true,
  });
  const headers = new Headers(response.headers);
  headers.set("Location", "/");
  return new Response(null, { status: 302, headers });
}

export async function loader() {
  throw redirect("/");
}

export default function SignOut() {
  return (
    <main>
      <h1>Sign out</h1>
      <Form method="post">
        <button type="submit">Sign out</button>
      </Form>
    </main>
  );
}
