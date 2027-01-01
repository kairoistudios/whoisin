import { Link, useLoaderData } from "react-router";
import type { Route } from "./+types/verify";

export function meta(_args: Route.MetaArgs) {
  return [{ title: "Verify sign-in · Who Is In" }];
}

export function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token");
  const callbackURL = url.searchParams.get("callbackURL") || "/";
  if (token) {
    const verify = new URL("/api/auth/magic-link/verify", url.origin);
    verify.searchParams.set("token", token);
    verify.searchParams.set("callbackURL", callbackURL);
    throw Response.redirect(verify.toString(), 302);
  }
  return { callbackURL };
}

export default function Verify() {
  const data = useLoaderData<typeof loader>();
  return (
    <main>
      <h1>Check your email</h1>
      <p>
        Open the magic link from your email to finish signing in. Links expire
        after 15 minutes and can be used once.
      </p>
      <p>
        After you sign in you will continue to <code>{data.callbackURL}</code>.
      </p>
      <p>
        <Link to="/sign-in">Request another link</Link>
      </p>
    </main>
  );
}
