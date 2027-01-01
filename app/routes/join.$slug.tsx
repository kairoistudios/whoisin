import { Form, Link, redirect } from "react-router";
import type { Route } from "./+types/join.$slug";
import { getRequestServices } from "~/lib/context.server";
import { verifyInviteToken } from "~/lib/communities.server";
import { getActor } from "~/lib/guards.server";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Join community · Who Is In" }];
}

export async function loader({ request, params, context }: Route.LoaderArgs) {
  const services = getRequestServices(context);
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const community = await verifyInviteToken(services.db, params.slug, token);
  if (!community) {
    throw new Response("Invite link is invalid.", { status: 404 });
  }
  const actor = await getActor(services.auth, services.db, request);
  if (actor) {
    throw redirect(`/enroll/${community.id}`);
  }
  return {
    community: { id: community.id, name: community.name, slug: community.slug },
    next: `/enroll/${community.id}`,
  };
}

export default function Join({ loaderData }: Route.ComponentProps) {
  return (
    <main>
      <h1>Join {loaderData.community.name}</h1>
      <p>
        Sign in with a magic link, then agree to the financial implications and
        submit your name, address, and email for matching.
      </p>
      <Form method="get" action="/sign-in">
        <input type="hidden" name="next" value={loaderData.next} />
        <button type="submit">Sign in to continue</button>
      </Form>
      <p>
        <Link to="/">Back</Link>
      </p>
    </main>
  );
}
